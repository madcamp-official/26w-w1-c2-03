import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

// 구글·카카오 로그인이 끝나면 돌아오는 주소. 받은 code를 로그인 쿠키로 바꿈
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
    console.error("로그인 실패", error.code, error.message);
  }
  const login = new URL("/login", request.url);
  login.searchParams.set("error", "1");
  login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}
