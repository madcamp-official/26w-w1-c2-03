import { headers } from "next/headers";

// 초대 링크 앞부분. 지금 접속한 주소를 그대로 씀 (예: http://localhost:3000)
export async function siteOrigin() {
  const head = await headers();
  const host = head.get("x-forwarded-host") ?? head.get("host");
  return `${head.get("x-forwarded-proto") ?? "http"}://${host}`;
}
