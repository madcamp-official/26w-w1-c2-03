// 로그인 뒤 돌아갈 주소. 우리 서비스 안의 주소만 허용해서 다른 사이트로 보내지 못하게 함
export function safeNext(next: string | null | undefined, fallback = "/dashboard") {
  if (!next) return fallback;
  const base = "http://moyeo.invalid";
  const url = URL.canParse(next, base) ? new URL(next, base) : null;
  return next.startsWith("/") && url?.origin === base ? url.pathname + url.search : fallback;
}
