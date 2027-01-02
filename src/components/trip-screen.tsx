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
import { Backdrop } from "./backdrop";
import { Icon } from "./icons";
import { Loading, Notice, wrapClass } from "./ui";

// 여행 안의 모든 화면이 함께 쓰는 틀: 로그인과 구성원 확인, 배경 사진, 메뉴

const TABS = [
  ["", "개요", "개요", "home"],
  ["/plan", "여행 계획", "계획", "check"],
  ["/timeline", "타임라인", "타임라인", "calendar"],
  ["/info", "여행 정보", "정보", "pin"],
  ["/reservations", "예약", "예약", "ticket"],
  ["/budget", "예산", "예산", "won"],
] as const;
type Tab = (typeof TABS)[number][0];

export type TripContext = {
  supabase: Supabase;
  base: string; // /trips/여행id
  trip: Trip;
  place: string | null; // 확정한 여행지 이름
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
  // true를 돌려주면 여행 메뉴 없이 내용만 보여줌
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
        <Backdrop />
        <SiteHeader next={here} />
        <Notice title="여행을 열 수 없어요">
          {error.status === 403
            ? "이 여행의 구성원만 볼 수 있어요. 초대받았다면 받은 링크를 먼저 열어 주세요."
            : error.message}
        </Notice>
      </>
    );
  }

  const { trip, members, place } = context;
  const content = await children(context);
  const backdrop = <Backdrop region={place} />;
  if (bare?.(query)) {
    return (
      <>
        {backdrop}
        <SiteHeader next={here} />
        {content}
      </>
    );
  }
  return (
    <>
      <RefreshOnReturn />
      {backdrop}
      <SiteHeader
        next={here}
        trip={{
          title: trip.title,
          links: TABS.map(([path, name]) => ({ href: base + path, name, on: path === tab })),
          membersPath: `${base}/members`,
        }}
      />
      <main className={`flex flex-1 flex-col gap-8 pt-7 pb-16 sm:gap-10 sm:pt-10 ${wrapClass}`}>
        <p className="-mb-5 text-center text-sm font-medium text-sub sm:-mb-7">
          <span className="text-ink max-lg:hidden">{trip.title} · </span>
          {formatPeriod(trip.start_date, trip.end_date)} · {formatNights(trip.start_date, trip.end_date)} ·{" "}
          {trip.headcount}명 중 {members.length}명 참여
        </p>
        {content}
      </main>
      <nav
        aria-label="여행 메뉴"
        className="trip-tabs fixed inset-x-3 bottom-3 z-30 mx-auto grid max-w-[560px] grid-cols-6 rounded-[26px] border border-line bg-[rgb(38_48_52/0.94)] p-1.5 backdrop-blur-xl lg:hidden"
      >
        {TABS.map(([path, , name, icon]) => (
          <Link
            key={path}
            href={base + path}
            aria-current={path === tab ? "page" : undefined}
            className={`flex flex-col items-center gap-0.5 rounded-[20px] py-2 text-[11px] whitespace-nowrap ${
              path === tab ? "bg-fill font-semibold" : "text-sub"
            }`}
          >
            <Icon name={icon} />
            {name}
          </Link>
        ))}
      </nav>
    </>
  );
}

async function loadTrip(tripId: string) {
  const { supabase, userId, role } = await requireTrip(tripId);
  const [trip, steps, members] = await Promise.all([
    supabase.from("trips").select("*, destination:destinations!trips_id_destination_id_fkey(name)").eq("id", tripId).single(),
    supabase.from("trip_steps").select("step, status").eq("trip_id", tripId).order("step"),
    listMembers(supabase, tripId, userId),
  ]);
  const { destination, ...row } = unwrap(trip) as Trip & { destination: { name: string } | null };
  const everyone = members as unknown as Member[];
  return {
    supabase,
    trip: row,
    place: destination?.name ?? null,
    steps: unwrap(steps) as Step[],
    members: everyone,
    me: everyone.find((member) => member.is_me)!,
    canEdit: role !== "viewer",
  };
}
