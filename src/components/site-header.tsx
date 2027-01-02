import Link from "next/link";
import { loginPath } from "@/lib/call-api";
import { getPageUser } from "@/lib/page-user";
import { MobileMenu } from "./mobile-menu";
import { Avatar } from "./ui";

// 화면 위에 떠 있는 둥근 메뉴

export type NavLink = { href: string; name: string; on?: boolean };

const PUBLIC_LINKS: NavLink[] = [
  { href: "/#places", name: "여행지" },
  { href: "/#course", name: "여행 코스" },
  { href: "/#together", name: "단체 여행" },
  { href: "/#about", name: "모여 소개" },
];
const MY_LINKS: NavLink[] = [
  { href: "/dashboard", name: "내 여행" },
  { href: "/trips/new", name: "새 여행 만들기" },
];

type BarProps = {
  links: NavLink[];
  action: { href: string; name: string };
  title?: string; // 좁은 화면에서 로고 옆에 보이는 이름
  home?: string;
  menuLinks?: NavLink[]; // 좁은 화면의 메뉴에만 더 나오는 것
  userName?: string;
};

function NavBar({ links, action, title, home = "/", menuLinks = [], userName }: BarProps) {
  return (
    <header className="sticky top-3 z-30 mx-auto mt-3 w-full max-w-[1352px] px-4 sm:top-5 sm:mt-5 sm:px-5">
      <div className="flex h-[60px] items-center justify-between gap-3 rounded-full border border-line bg-[rgb(70_84_90/0.5)] pr-2 pl-3 shadow-[0_8px_30px_rgb(0_0_0/0.18)] backdrop-blur-[22px] lg:grid lg:h-[66px] lg:grid-cols-[1fr_auto_1fr] lg:pl-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href={home}
            aria-label="모여 첫 화면"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-fill font-semibold"
          >
            모
          </Link>
          <p className="min-w-0 truncate text-sm font-semibold lg:hidden">{title ?? "모여"}</p>
        </div>
        <nav aria-label="주요 메뉴" className="hidden gap-1 lg:flex">
          {links.map(({ href, name, on }) => (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-10 items-center rounded-full px-4 text-sm font-medium transition-colors hover:bg-white/15 ${on ? "bg-fill font-semibold" : ""}`}
            >
              {name}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center justify-end gap-1 lg:gap-2.5">
          {userName && (
            <details className="group relative hidden lg:block">
              <summary aria-label={`${userName} 계정 메뉴`} className="cursor-pointer list-none rounded-full [&::-webkit-details-marker]:hidden">
                <Avatar name={userName} />
              </summary>
              <div className="absolute top-12 right-0 w-52 rounded-[20px] border border-line bg-[#1e282c] p-3 shadow-xl">
                <p className="truncate px-3 py-2 font-semibold">{userName}</p>
                {MY_LINKS.map(({ href, name }) => (
                  <Link key={href} href={href} className="block rounded-full px-3 py-2 text-sm hover:bg-white/10">
                    {name}
                  </Link>
                ))}
                <LogoutButton className="w-full px-3 text-left" />
              </div>
            </details>
          )}
          <Link
            href={action.href}
            className="inline-flex min-h-10 items-center rounded-full bg-white px-4 text-[13px] font-semibold text-deep transition-colors hover:bg-accent lg:min-h-11 lg:px-5 lg:text-sm"
          >
            {action.name}
          </Link>
          <MobileMenu title={title} links={[...links, ...menuLinks]}>
            {userName && (
              <div className="flex items-center gap-3">
                <Avatar name={userName} />
                <p className="min-w-0 flex-1 truncate font-semibold">{userName}</p>
                <LogoutButton className="rounded-full border border-line px-5" />
              </div>
            )}
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}

const LogoutButton = ({ className }: { className: string }) => (
  <form action="/auth/logout" method="post">
    <button type="submit" className={`min-h-11 cursor-pointer text-sm hover:underline ${className}`}>
      로그아웃
    </button>
  </form>
);

// 첫 화면과 로그인 화면의 메뉴. 로그인했는지 보지 않음
export const PublicHeader = () => <NavBar links={PUBLIC_LINKS} action={{ href: "/dashboard", name: "여행 시작" }} />;

// 로그인한 사람을 확인하는 메뉴. next는 로그인한 뒤 돌아올 주소
// trip을 주면 여행 안의 메뉴로 바뀜
export async function SiteHeader({
  next,
  trip,
}: {
  next: string;
  trip?: { title: string; links: NavLink[]; membersPath: string };
}) {
  const user = await getPageUser();
  if (!user) return <NavBar links={PUBLIC_LINKS} action={{ href: loginPath(next), name: "로그인" }} />;
  if (trip) {
    return (
      <NavBar
        home="/dashboard"
        title={trip.title}
        links={trip.links}
        action={{ href: trip.membersPath, name: "구성원 초대" }}
        menuLinks={[{ href: trip.membersPath, name: "구성원 관리" }, ...MY_LINKS]}
        userName={user.name}
      />
    );
  }
  return (
    <NavBar
      home="/"
      links={MY_LINKS.map((link) => ({ ...link, on: link.href === next }))}
      action={{ href: "/trips/new", name: "새 여행" }}
      userName={user.name}
    />
  );
}
