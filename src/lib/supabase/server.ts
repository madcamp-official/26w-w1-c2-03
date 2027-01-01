import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "./env";

// 서버에서 실행되는 코드(page.tsx, API 등)에서 사용. 요청마다 새로 만들 것
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // 화면(Server Component)에서는 쿠키를 쓸 수 없음. proxy.ts가 대신 갱신함
        }
      },
    },
  });
}
