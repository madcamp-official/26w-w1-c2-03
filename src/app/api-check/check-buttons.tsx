"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Answer = { data?: unknown; error?: { message: string } };

async function call(url: string, init?: RequestInit) {
  try {
    const answer: Answer = await (await fetch(url, init)).json();
    return answer.error ? `❌ ${answer.error.message}` : `✅ ${answer.data}`;
  } catch {
    return "❌ 서버에 연결하지 못했어요.";
  }
}

export function CheckButton({ target }: { target: string }) {
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="mt-2 text-sm">
      <button
        type="button"
        disabled={busy}
        className="cursor-pointer rounded border border-gray-300 px-3 py-1 disabled:opacity-50"
        onClick={async () => {
          setBusy(true);
          setResult(await call(`/api/dev/check?target=${target}`, { method: "POST" }));
          setBusy(false);
        }}
      >
        {busy ? "확인 중..." : "불러 보기"}
      </button>
      {result && <p className="mt-2 break-words">{result}</p>}
    </div>
  );
}

export function LoginStatus() {
  const [name, setName] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/me")
      .then((response) => response.json())
      .then((answer: { data?: { profile: { name: string } } }) => setName(answer.data?.profile.name ?? null))
      .catch(() => setName(null));
  }, []);

  if (name === undefined) return <p className="mt-2 text-sm">확인 중...</p>;
  if (name === null) {
    return (
      <p className="mt-2 text-sm">
        ⬜ 로그인하지 않았어요.{" "}
        <Link href="/login?next=/api-check" className="underline">
          로그인하기
        </Link>
      </p>
    );
  }
  return (
    <form action="/auth/logout" method="post" className="mt-2 flex items-center gap-3 text-sm">
      <span>✅ {name}님으로 로그인했어요.</span>
      <button type="submit" className="cursor-pointer underline">
        로그아웃
      </button>
    </form>
  );
}
