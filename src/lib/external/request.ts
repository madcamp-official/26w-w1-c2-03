import { ApiError } from "@/lib/api/http";

// 외부 API를 부를 때 함께 쓰는 코드. 키는 서버에서만 읽음

export const externalError = (service: string, detail: string) => {
  console.error(`[${service}] ${detail}`); // 키나 주소 전체는 기록하지 않음
  return new ApiError(
    502,
    "EXTERNAL_API_ERROR",
    `${service}에서 정보를 가져오지 못했어요. 잠시 뒤 다시 시도해 주세요`,
  );
};

export const quotaError = (service: string) =>
  new ApiError(429, "EXTERNAL_API_LIMIT", `${service}의 호출 한도를 넘었어요. 나중에 다시 시도해 주세요`);

export const keyRejected = (service: string, name: string) => {
  console.error(`[${service}] 키가 거절됨. .env.local의 ${name}와 활용신청 상태를 확인하세요`);
  return new ApiError(502, "EXTERNAL_API_KEY_REJECTED", `${service}가 키를 받아주지 않았어요`);
};

export function requireKey(service: string, name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new ApiError(502, "EXTERNAL_API_KEY_MISSING", `${service} 키(${name})가 아직 없어요`);
  }
  return value;
}

export async function callExternal(
  service: string,
  url: string | URL,
  init: RequestInit = {},
  timeoutMs = 10_000,
) {
  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    return { status: response.status, text: await response.text() };
  } catch (error) {
    throw externalError(service, error instanceof Error ? error.name : "연결 실패");
  }
}

// 같은 조회를 반복하지 않도록 잠깐 기억해 둠 (서버 메모리라 재시작하면 사라짐)
const memory = new Map<string, { until: number; value: Promise<unknown> }>();

export function remember<T>(key: string, minutes: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const saved = memory.get(key);
  if (saved && saved.until > now) return saved.value as Promise<T>;
  if (memory.size > 1000) memory.clear();
  const value = load();
  memory.set(key, { until: now + minutes * 60_000, value });
  value.catch(() => memory.delete(key)); // 실패는 기억하지 않음
  return value;
}
