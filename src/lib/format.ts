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

// 강릉 → 강릉으로, 속초 → 속초로, 서울 → 서울로
export function withRo(word: string) {
  const last = (word.charCodeAt(word.length - 1) - 0xac00) % 28; // 받침 번호. 8은 ㄹ
  return `${word}${last > 0 && last !== 8 ? "으로" : "로"}`;
}

export const formatWon = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;

// 80 → 1시간 20분
export function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours}시간`, (rest || !hours) && `${rest}분`].filter(Boolean).join(" ");
}

// 2027-02-12 → 2월 12일
export const formatDay = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;

// DB의 시각(UTC)을 한국 시간으로: 2월 12일 11:00
export function formatMeeting(value: string) {
  const [date, time] = koreaDateTime(value);
  return `${formatDay(date)} ${time}`;
}

// ["2027-02-12", "11:00"]
export const koreaDateTime = (value: string) =>
  new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Seoul" })
    .format(new Date(value))
    .split(" ");

export const mapLink = (query: string) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
