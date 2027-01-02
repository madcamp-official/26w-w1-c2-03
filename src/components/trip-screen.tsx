import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { requireTrip, type Supabase } from "@/lib/api/auth";
import { ApiError, unwrap } from "@/lib/api/http";
import { loginPath } from "@/lib/call-api";
import { formatNights, formatPeriod } from "@/lib/format";
import { listMembers } from "@/lib/trips/members";
import type { Member, Step, Trip } from "@/lib/trips/types";
import { RefreshOnReturn } from "./refresh-on-return";
import { SiteHeader } from "./site-header";
import { buttonClass, Loading, Notice } from "./ui";

// 여행 안의 모든 화면이 함께 쓰는 틀: 로그인과 구성원 확인, 위쪽 제목과 탭

const TABS = [
  ["", "개요"],
  ["/plan", "여행 계획"],
  ["/timeline", "타임라인"],
  ["/info", "여행 정보"],
  ["/reservations", "예약"],
  ["/budget", "예산"],
] as const;
type Tab = (typeof TABS)[number][0];

export type TripContext = {
  supabase: Supabase;
  base: string; // /trips/여행id
  trip: Trip;
  steps: Step[];
  members: Member[];
  me: Member;
  canEdit: boolean;
  query: Record<string, string | string[] | undefined>;
};

type Props = {
  page: {
    params: Promise<{ tripId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
  };
  tab: Tab;
  path?: Tab | "/members"; // 탭과 주소가 다른 화면에서만
  // true를 돌려주면 제목과 탭 없이 내용만 보여줌
  bare?: (query: TripContext["query"]) => boolean;
  children: (context: TripContext) => ReactNode | Promise<ReactNode>;
};

export function TripScreen(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Screen {...props} />
    </Suspense>
  );
}

async function Screen({ page, tab, path = tab, bare, children }: Props) {
  await io(); // 미리 만들어 두지 않고 요청이 올 때마다 새로 그림
  const { tripId } = await page.params;
  const query = await page.searchParams;
  const base = `/trips/${tripId}`;
  const here = base + path;

  let context: TripContext;
  try {
    context = { ...(await loadTrip(tripId)), base, query };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) redirect(loginPath(here));
    return (
      <>
        <SiteHeader next={here} />
        <Notice title="여행을 열 수 없어요">
          {error.status === 403
            ? "이 여행의 구성원만 볼 수 있어요. 초대받았다면 받은 링크를 먼저 열어 주세요."
            : error.message}
        </Notice>
      </>
    );
  }

  const { trip, members } = context;
  const content = await children(context);
  if (bare?.(query)) {
    return (
      <>
        <SiteHeader next={here} />
        {content}
      </>
    );
  }
  return (
    <>
      <RefreshOnReturn />
      <SiteHeader next={here} />
      <div className="border-b border-line">
        <div className="mx-auto w-full max-w-[1240px] px-5 pt-5 sm:pt-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="min-w-0 text-xl font-bold break-words sm:text-2xl">{trip.title}</p>
            <p className="text-[15px] text-sub">
              {formatPeriod(trip.start_date, trip.end_date)} · {formatNights(trip.start_date, trip.end_date)}
            </p>
            <div className="flex items-center gap-4 sm:ml-auto">
              <span className="text-[15px] font-medium">
                구성원 {members.length}/{trip.headcount}명
              </span>
              <Link href={`${base}/members`} className={buttonClass("outline", "max-sm:hidden")}>
                구성원 초대
              </Link>
            </div>
          </div>
          <nav aria-label="여행 메뉴" className="mt-3 flex justify-between overflow-x-auto sm:justify-start sm:gap-8">
            {TABS.map(([path, name]) => (
              <Link
                key={path}
                href={base + path}
                aria-current={path === tab ? "page" : undefined}
                className={`shrink-0 border-b-3 py-3 max-sm:text-sm sm:px-1 ${
                  path === tab ? "border-ink font-bold" : "border-transparent font-medium text-sub"
                }`}
              >
                {name}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-7 px-5 py-6 sm:py-10">{content}</main>
    </>
  );
}

async function loadTrip(tripId: string) {
  const { supabase, userId, role } = await requireTrip(tripId);
  const [trip, steps, members] = await Promise.all([
    supabase.from("trips").select("*").eq("id", tripId).single(),
    supabase.from("trip_steps").select("step, status").eq("trip_id", tripId).order("step"),
    listMembers(supabase, tripId, userId),
  ]);
  const everyone = members as unknown as Member[];
  return {
    supabase,
    trip: unwrap(trip) as Trip,
    steps: unwrap(steps) as Step[],
    members: everyone,
    me: everyone.find((member) => member.is_me)!,
    canEdit: role !== "viewer",
  };
}
