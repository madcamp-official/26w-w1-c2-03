import type { Metadata } from "next";
import { Suspense } from "react";
import { Backdrop } from "@/components/backdrop";
import { PublicHeader } from "@/components/site-header";
import { PageTitle, panelClass } from "@/components/ui";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "로그인 | 모여" };

export default function LoginPage() {
  return (
    <>
      <Backdrop region="부산" size="full" />
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-[472px] flex-1 flex-col gap-8 px-4 pt-10 pb-20 sm:pt-16">
        <PageTitle title={"로그인하고\n같이 떠나요"} sub="처음이면 자동으로 가입돼요." />
        <div className={`min-h-[180px] p-6 ${panelClass}`}>
          <Suspense>
            <LoginForm isDev={process.env.NODE_ENV === "development"} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
