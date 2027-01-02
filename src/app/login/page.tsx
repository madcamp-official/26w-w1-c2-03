import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-sm p-8">
      <h1 className="text-2xl font-bold">모여 로그인</h1>
      <Suspense>
        <LoginForm isDev={process.env.NODE_ENV === "development"} />
      </Suspense>
    </main>
  );
}
