"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ isDev }: { isDev: boolean }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [message, setMessage] = useState(
    params.get("error") ? "로그인하지 못했어요. 다시 시도해 주세요." : "",
  );

  async function loginWith(provider: "google" | "kakao") {
    setMessage("");
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) setMessage("로그인을 시작하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  }

  async function loginWithEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const { error } = await createClient().auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (error) setMessage("이메일이나 비밀번호가 맞지 않아요.");
    else window.location.assign(next);
  }

  return (
    <div className="mt-6 flex flex-col gap-3">
      <button
        type="button"
        onClick={() => loginWith("google")}
        className="cursor-pointer rounded-lg border border-gray-300 px-4 py-3 font-medium"
      >
        Google로 계속하기
      </button>
      <button
        type="button"
        onClick={() => loginWith("kakao")}
        className="cursor-pointer rounded-lg bg-[#FEE500] px-4 py-3 font-medium text-black"
      >
        카카오로 계속하기
      </button>
      {message && (
        <p role="alert" className="text-sm text-red-600">
          {message}
        </p>
      )}
      {isDev && (
        <form onSubmit={loginWithEmail} className="mt-6 flex flex-col gap-2 border-t border-gray-300 pt-6 text-sm">
          <p>개발용: Supabase에서 직접 만든 계정으로 로그인 (배포하면 보이지 않아요)</p>
          <input name="email" type="email" required placeholder="이메일" aria-label="이메일" className="rounded border border-gray-300 px-3 py-2" />
          <input name="password" type="password" required placeholder="비밀번호" aria-label="비밀번호" className="rounded border border-gray-300 px-3 py-2" />
          <button type="submit" className="cursor-pointer rounded border border-gray-300 px-3 py-2">
            이메일로 로그인
          </button>
        </form>
      )}
    </div>
  );
}
