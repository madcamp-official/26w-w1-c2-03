import { tripDays } from "./date";

// 화면에 보여줄 글자 모양 만들기. 날짜는 "2027-02-12" 모양의 글자로 받음

const weekday = (date: string) =>
  "일월화수목금토"[new Date(`${date}T00:00:00Z`).getUTCDay()];

const full = (date: string) => `${date.replaceAll("-", ".")}(${weekday(date)})`;

// 2027.02.12(금) – 02.13(토)
export function formatPeriod(start: string, end: string) {
  if (start === end) return full(start);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${full(start)} – ${sameYear ? full(end).slice(5) : full(end)}`;
}

// 1박 2일, 하루면 당일치기
export function formatNights(start: string, end: string) {
  const days = tripDays(start, end);
  return days === 1 ? "당일치기" : `${days - 1}박 ${days}일`;
}

// 동그라미 안에 넣을 한 글자. 김민지 → 민, Jin → J
export const initialOf = (name: string) =>
  /^[가-힣]{3}$/.test(name) ? name[1] : (Array.from(name)[0] ?? "?");
