import { ApiError } from "@/lib/api/http";
import { callExternal, externalError, keyRejected, quotaError, requireKey } from "./request";

// 구글 Gemini API(무료 등급). 정해진 모양(JSON Schema)으로만 답하게 함
// 무료 등급에 보낸 내용은 구글이 제품 개선에 쓸 수 있어서, 구성원의 이름과 이메일은 보내지 않음

const SERVICE = "AI 추천";

type Part = { text?: string; thought?: boolean };

export async function askAI<T>(options: {
  instructions: string;
  input: unknown;
  schema: object;
  // 답이 쓸 만한지 확인. 아니면 null
  parse: (answer: unknown) => T | null;
}): Promise<T> {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const { status, text } = await callExternal(
    SERVICE,
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: {
        "x-goog-api-key": requireKey(SERVICE, "GEMINI_API_KEY"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: options.instructions }] },
        contents: [{ role: "user", parts: [{ text: JSON.stringify(options.input) }] }],
        generationConfig: {
          maxOutputTokens: 32_768, // 생각하는 데 쓴 양도 여기에 들어감
          thinkingConfig: { thinkingLevel: "LOW" },
          responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: options.schema } },
        },
      }),
    },
    110_000,
  );
  // 키가 틀리면 401이 아니라 400으로 옴
  if (status === 401 || status === 403 || (status === 400 && text.includes("API_KEY_INVALID"))) {
    throw keyRejected(SERVICE, "GEMINI_API_KEY");
  }
  if (status === 429) {
    if (!text.includes("PerDay")) throw quotaError(SERVICE);
    throw new ApiError(429, "RATE_LIMITED", "오늘 쓸 수 있는 무료 AI 횟수를 다 썼어요. 내일 다시 시도해 주세요");
  }
  if (status === 503) {
    throw new ApiError(502, "EXTERNAL_API_ERROR", "지금 AI를 쓰는 사람이 많아요. 잠시 뒤 다시 시도해 주세요");
  }

  let response;
  try {
    response = JSON.parse(text);
  } catch {
    throw externalError(SERVICE, `JSON이 아닌 응답 (HTTP ${status})`);
  }
  const candidate = response.candidates?.[0];
  if (status !== 200 || candidate?.finishReason !== "STOP") {
    const reason = response.error?.status ?? candidate?.finishReason ?? response.promptFeedback?.blockReason;
    throw externalError(SERVICE, `HTTP ${status}, ${reason}`);
  }
  const answer = ((candidate.content?.parts ?? []) as Part[])
    .filter((part) => !part.thought)
    .map((part) => part.text ?? "")
    .join("");
  try {
    const parsed = options.parse(JSON.parse(answer));
    if (parsed !== null) return parsed;
  } catch {
    // 아래에서 함께 처리
  }
  throw externalError(SERVICE, "쓸 수 있는 답이 없음");
}

// 모든 칸을 반드시 채우고, 다른 칸은 만들지 못하게 함
export const objectSchema = (properties: Record<string, object>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
