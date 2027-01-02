import { ApiError } from "./http";

// 한 사람이 짧은 시간에 너무 많이 부르는 것을 막음
// 서버 메모리에만 세므로, 서버가 여러 대면 대마다 따로 셈
const calls = new Map<string, number[]>();

export function limitCalls(key: string, max: number, minutes: number) {
  const now = Date.now();
  const since = now - minutes * 60_000;
  const recent = (calls.get(key) ?? []).filter((time) => time > since);
  if (recent.length >= max) {
    throw new ApiError(429, "RATE_LIMITED", "너무 자주 요청했어요. 잠시 뒤 다시 시도해 주세요");
  }
  if (calls.size > 5000) calls.clear();
  calls.set(key, [...recent, now]);
}
