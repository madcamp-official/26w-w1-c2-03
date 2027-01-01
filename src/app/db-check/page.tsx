import { Suspense } from "react";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

// 개발용 화면: DB 연결이 되는지 확인. 서비스 배포 전에 지워도 됨
export default function DbCheckPage() {
  return (
    <main className="mx-auto w-full max-w-xl p-8">
      <h1 className="text-2xl font-bold">DB 연결 확인</h1>
      <Suspense fallback={<p className="mt-4">확인 중...</p>}>
        <Result />
      </Suspense>
    </main>
  );
}

async function Result() {
  if (!hasSupabaseEnv) {
    return (
      <p className="mt-4">
        ❌ .env.local에 주소와 공개 키를 넣고 npm run dev를 다시 실행해 주세요.
      </p>
    );
  }

  // 로그인 없이 부를 수 있는 함수로 확인. 없는 초대 코드라서 빈 결과가 오면 정상
  const supabase = await createClient();
  const { error } = await supabase.rpc("get_invite", { p_code: "db-check" });
  if (!error) return <p className="mt-4">✅ Supabase DB에 연결됐어요.</p>;

  return (
    <div className="mt-4">
      <p>❌ {explain(error.code, error.message)}</p>
      <pre className="mt-4 whitespace-pre-wrap text-sm">
        {error.code} {error.message}
      </pre>
    </div>
  );
}

function explain(code: string, message: string) {
  if (code === "PGRST202") {
    return "연결은 됐지만 DB 함수가 없어요. supabase/schema.sql을 SQL Editor에서 실행했는지 확인해 주세요.";
  }
  if (/api key|jwt/i.test(message)) return "공개 키가 맞지 않아요.";
  if (/fetch failed/i.test(message)) return "주소에 접속할 수 없어요. Project URL을 확인해 주세요.";
  return "연결 중 오류가 났어요. 아래 문구를 확인해 주세요.";
}
