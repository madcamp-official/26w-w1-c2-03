import Link from "next/link";
import { loginPath } from "@/lib/call-api";
import { getPageUser } from "@/lib/page-user";
import { Avatar, buttonClass } from "./ui";

// 화면 맨 위 줄. next는 로그인한 뒤 돌아올 주소
export async function SiteHeader({ next }: { next: string }) {
  const user = await getPageUser();
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-[72px] w-full max-w-[1240px] items-center justify-between px-5">
        <div className="flex items-center gap-5 sm:gap-8">
          <Link href="/" className="text-2xl font-bold text-accent">
            모여
          </Link>
          {user && (
            <Link href="/dashboard" className="py-2.5 font-medium">
              내 여행
            </Link>
          )}
        </div>
        {user ? (
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-2">
              <Avatar name={user.name} />
              <span className="max-w-32 truncate max-sm:sr-only text-[15px] font-medium">{user.name}</span>
            </span>
            <form action="/auth/logout" method="post">
              <button type="submit" className="min-h-11 cursor-pointer px-2 text-sm text-sub">
                로그아웃
              </button>
            </form>
          </div>
        ) : (
          <Link href={loginPath(next)} className={buttonClass("outline")}>
            로그인
          </Link>
        )}
      </div>
    </header>
  );
}
