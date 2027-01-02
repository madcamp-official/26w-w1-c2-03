import { ApiError } from "@/lib/api/http";
import { callExternal, externalError, keyRejected, quotaError, requireKey } from "./request";

// OpenAI Responses API. 정해진 모양(JSON Schema)으로만 답하게 함

const SERVICE = "AI 추천";

type OutputItem = { type: string; content?: { type: string; text?: string }[] };

export async function askAI<T>(options: {
  name: string;
  instructions: string;
  input: unknown;
  schema: object;
  // 답이 쓸 만한지 확인. 아니면 null
  parse: (answer: unknown) => T | null;
}): Promise<T> {
  const { status, text } = await callExternal(
    SERVICE,
    "https://api.openai.com/v1/responses",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${requireKey(SERVICE, "OPENAI_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL?.trim() || "gpt-6-luna",
        instructions: options.instructions,
        input: JSON.stringify(options.input),
        max_output_tokens: 16_000,
        store: false,
        text: {
          format: { type: "json_schema", name: options.name, strict: true, schema: options.schema },
        },
      }),
    },
    110_000,
  );
  if (status === 401 || status === 403) throw keyRejected(SERVICE, "OPENAI_API_KEY");
  if (status === 429) {
    // 한도를 넘은 것과 충전 금액이 없는 것이 같은 429로 옴
    if (!text.includes("insufficient_quota")) throw quotaError(SERVICE);
    throw new ApiError(429, "EXTERNAL_API_LIMIT", "OpenAI 계정에 쓸 수 있는 금액이 없어요. 충전이 필요해요");
  }

  let response;
  try {
    response = JSON.parse(text);
  } catch {
    throw externalError(SERVICE, `JSON이 아닌 응답 (HTTP ${status})`);
  }
  if (status !== 200 || response.status !== "completed") {
    const reason = response.error?.code ?? response.incomplete_details?.reason ?? response.status;
    throw externalError(SERVICE, `HTTP ${status}, ${reason}`);
  }
  // 빈 메시지가 함께 섞여 오는 경우가 있어서, 쓸 수 있는 답이 나올 때까지 뒤에서부터 봄
  const texts = ((response.output ?? []) as OutputItem[])
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? [])
    .flatMap((part) => (part.type === "output_text" && part.text ? [part.text] : []));
  for (const candidate of texts.reverse()) {
    try {
      const answer = options.parse(JSON.parse(candidate));
      if (answer !== null) return answer;
    } catch {
      // 다음 후보를 확인
    }
  }
  throw externalError(SERVICE, "쓸 수 있는 답이 없음");
}

// strict 모드는 모든 칸이 required이고 다른 칸은 없어야 함
export const objectSchema = (properties: Record<string, object>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
