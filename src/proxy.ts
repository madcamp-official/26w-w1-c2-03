import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseEnv, supabaseKey, supabaseUrl } from "@/lib/supabase/env";

// 모든 요청 전에 실행되어 로그인 상태가 풀리지 않도록 갱신
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!hasSupabaseEnv) return response;

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // 로그인 쿠키가 담긴 응답이 캐시되어 다른 사람에게 가지 않도록 함
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // createServerClient와 이 줄 사이에 다른 코드를 넣지 말 것
  await supabase.auth.getClaims();
  return response;
}

// 모두가 함께 쓰는 지역 사진 주소에는 로그인 쿠키가 섞이지 않게 뺌
export const config = {
  matcher: ["/((?!api/photos|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
