import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl p-8">
      <h1 className="text-2xl font-bold">모여</h1>
      <p className="mt-2">AI 그룹 여행 플래너 (개발 중)</p>
      <Link href="/db-check" className="mt-6 inline-block underline">
        DB 연결 확인하기
      </Link>
      <Link href="/login" className="mt-3 block underline">
        로그인
      </Link>
    </main>
  );
}
