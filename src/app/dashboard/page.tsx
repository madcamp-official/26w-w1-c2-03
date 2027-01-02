import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Backdrop } from "@/components/backdrop";
import { Icon } from "@/components/icons";
import { SiteHeader } from "@/components/site-header";
import { Badge, buttonClass, chipClass, Empty, Loading, PageTitle, panelClass, SectionTitle, wrapClass } from "@/components/ui";
import { unwrap } from "@/lib/api/http";
import { todayInKorea, tripDays } from "@/lib/date";
import { formatNights, formatPeriod } from "@/lib/format";
import { requirePageUser } from "@/lib/page-user";
import { photoOf } from "@/lib/geo/landmarks";
import { listTrips, type Period } from "@/lib/trips/list";
import { STEP_NAMES } from "@/lib/trips/types";

export const metadata: Metadata = { title: "내 여행 | 모여" };

type Props = PageProps<"/dashboard">;
type Trip = Awaited<ReturnType<typeof listTrips>>[number];

const SECTIONS: [Period, string][] = [
  ["ongoing", "지금 여행 중"],
  ["upcoming", "다가오는 여행"],
  ["past", "다녀온 여행"],
];

const isMine = (trip: Trip) => trip.my_role === "owner";

// 주소의 ?show= 값과 그때 보여줄 여행
const FILTERS: [string, string, (trip: Trip) => boolean][] = [
  ["all", "전체", () => true],
  ["upcoming", "예정", (trip) => trip.period === "upcoming"],
  ["ongoing", "진행 중", (trip) => trip.period === "ongoing"],
  ["past", "지난 여행", (trip) => trip.period === "past"],
  ["mine", "내가 만든 여행", isMine],
  ["invited", "초대받은 여행", (trip) => !isMine(trip)],
];

export default function DashboardPage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Dashboard {...props} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: Props) {
  const { show } = await searchParams;
  const { supabase, userId } = await requirePageUser("/dashboard");
  const trips = await listTrips(supabase, userId);

  const owners = unwrap(
    await supabase
      .from("trip_members")
      .select("trip_id, profile:profiles(name)")
      .eq("role", "owner")
      .in("trip_id", trips.map((trip) => trip.id)),
  ) as unknown as { trip_id: string; profile: { name: string } | null }[];
  const ownerOf = (trip: Trip) =>
    isMine(trip) ? "나" : (owners.find((row) => row.trip_id === trip.id)?.profile?.name ?? "여행자");

  const current = FILTERS.find(([key]) => key === show) ?? FILTERS[0];
  const shown = trips.filter(current[2]);
  const today = todayInKorea();

  // 진행 중인 여행이 먼저, 없으면 가장 가까운 여행
  const nearest = trips.find((trip) => trip.period === "ongoing") ?? trips.find((trip) => trip.period === "upcoming");
  const name = nearest && (nearest.destination?.name ?? nearest.title);

  return (
    <>
      <Backdrop region={nearest?.destination?.name} />
      <SiteHeader next="/dashboard" />
      <main className={`flex flex-1 flex-col gap-9 pt-10 pb-16 sm:pt-14 ${wrapClass}`}>
        {trips.length === 0 ? (
          <FirstTrip />
        ) : (
          <>
            {nearest ? (
              <PageTitle
                title={
                  nearest.period === "ongoing"
                    ? `${name}, ${tripDays(nearest.start_date, today)}일째예요`
                    : `${name}까지 ${tripDays(today, nearest.start_date) - 1}일 남았어요`
                }
                sub={progressOf(nearest)}
              >
                <Link href={nextPath(nearest)} className={buttonClass("accent")}>
                  {nextName(nearest)}
                </Link>
                <Link href="/trips/new" className={buttonClass("glass")}>
                  새 여행 만들기
                </Link>
              </PageTitle>
            ) : (
              <PageTitle title="다음엔 어디로 떠날까요?" sub="여행명과 날짜, 인원만 정하면 바로 초대할 수 있어요.">
                <Link href="/trips/new" className={buttonClass("accent")}>
                  새 여행 만들기
                </Link>
              </PageTitle>
            )}

            <nav aria-label="여행 골라 보기" className="flex flex-wrap gap-2">
              {FILTERS.map(([key, name, match]) => {
                const on = key === current[0];
                return (
                  <Link
                    key={key}
                    href={key === "all" ? "/dashboard" : `/dashboard?show=${key}`}
                    scroll={false}
                    aria-current={on ? "true" : undefined}
                    className={chipClass(on)}
                  >
                    {name} {trips.filter(match).length}
                  </Link>
                );
              })}
            </nav>

            {shown.length === 0 && <Empty>여기에 해당하는 여행이 없어요.</Empty>}
            {SECTIONS.map(([period, title]) => {
              const group = shown.filter((trip) => trip.period === period);
              if (group.length === 0) return null;
              // 지난 여행은 최근에 다녀온 것부터
              if (period === "past") group.reverse();
              return (
                <section key={period} className="flex flex-col gap-4">
                  <SectionTitle side={<span className="text-sm text-sub">{group.length}개</span>}>{title}</SectionTitle>
                  {period === "past" ? (
                    <ul className={`px-5 ${panelClass}`}>
                      {group.map((trip) => (
                        <PastTrip key={trip.id} trip={trip} owner={ownerOf(trip)} />
                      ))}
                    </ul>
                  ) : (
                    <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                      {group.map((trip) => (
                        <TripCard key={trip.id} trip={trip} owner={ownerOf(trip)} today={today} main={trip === nearest} />
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </>
        )}
      </main>
    </>
  );
}

const openStep = (trip: Trip) => trip.steps.find(({ status }) => status !== "done")?.step;

function progressOf(trip: Trip) {
  const step = openStep(trip);
  return step ? `6단계 중 ${step}단계, ${STEP_NAMES[step - 1]}` : "계획을 모두 마쳤어요";
}

const nextPath = (trip: Trip) => `/trips/${trip.id}/${trip.period === "upcoming" && openStep(trip) ? "plan" : "timeline"}`;
const nextName = (trip: Trip) =>
  trip.period !== "upcoming" || !openStep(trip) ? "일정 보기" : trip.my_role !== "viewer" ? "이어서 하기" : "계획 보기";

// 사진 카드. 카드 어디를 눌러도 여행이 열리고, 버튼은 바로 이어서 할 화면으로 감
function TripCard({ trip, owner, today, main }: { trip: Trip; owner: string; today: string; main: boolean }) {
  const done = trip.steps.filter(({ status }) => status === "done").length;
  return (
    <li
      className={`relative flex min-h-[340px] flex-col justify-between gap-16 overflow-hidden rounded-[20px] border bg-[#31474f] bg-cover bg-center p-5 sm:p-6 ${
        main ? "border-2 border-white" : "border-line"
      }`}
      style={{
        backgroundImage: `linear-gradient(180deg, rgb(11 18 21 / 0.1), rgb(11 18 21 / 0.88) 62%), url("${photoOf(trip.destination?.name) ?? photoOf("제주")}")`,
      }}
    >
      <div className="flex gap-1.5">
        <Badge kind="ink">
          {trip.period === "ongoing" ? `${tripDays(trip.start_date, today)}일째` : `D-${tripDays(today, trip.start_date) - 1}`}
        </Badge>
        <span className="rounded-full bg-night/60 px-2.5 py-0.5 text-xs font-semibold">
          {isMine(trip) ? "내가 만든 여행" : `${owner} 님이 초대`}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-2xl font-bold break-words">
          <Link href={`/trips/${trip.id}`} className="after:absolute after:inset-0">
            {trip.title}
          </Link>
        </h3>
        <p className="text-sm font-medium">
          {trip.destination?.name ?? "여행지 미정"} · {formatPeriod(trip.start_date, trip.end_date)}
        </p>
        <p className="text-sm font-medium">
          {formatNights(trip.start_date, trip.end_date)} · {trip.headcount}명 중 {trip.member_count}명 참여
        </p>
        <div aria-hidden className="mt-1 h-1.5 overflow-hidden rounded-full bg-fill">
          <div className="h-full rounded-full bg-white" style={{ width: `${(done / 6) * 100}%` }} />
        </div>
        <p className="text-sm font-medium">{progressOf(trip)}</p>
        <Link href={nextPath(trip)} className={buttonClass(main ? "accent" : "glass", "relative mt-1 self-start")}>
          {nextName(trip)}
        </Link>
      </div>
    </li>
  );
}

function PastTrip({ trip, owner }: { trip: Trip; owner: string }) {
  return (
    <li className="border-t border-line first:border-0">
      <Link href={`/trips/${trip.id}`} className="flex items-center gap-4 py-4">
        <span
          aria-hidden
          className="size-14 shrink-0 rounded-[14px] bg-fill bg-cover bg-center"
          style={{ backgroundImage: `url("${photoOf(trip.destination?.name) ?? photoOf("제주")}")` }}
        />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words">{trip.title}</span>
          <span className="block text-sm text-sub">
            {trip.destination?.name ?? "여행지 미정"} · {formatPeriod(trip.start_date, trip.end_date)} · 여행장 {owner}
          </span>
        </span>
        <Icon name="next" />
      </Link>
    </li>
  );
}

function FirstTrip() {
  const guide = [
    ["여행 만들기", "여행명, 날짜, 인원을 입력해요"],
    ["구성원 초대", "링크를 보내면 각자 출발지와 취향을 적어요"],
    ["함께 계획", "투표로 정하고 일정을 골라요"],
  ];
  return (
    <>
      <PageTitle title="첫 여행을 만들어 볼까요?" sub="여행명과 날짜, 인원만 정하면 여행 공간이 만들어져요.">
        <Link href="/trips/new" className={buttonClass("accent")}>
          새 여행 만들기
        </Link>
      </PageTitle>
      <p className="-mt-3 text-center text-sm text-sub">초대받았나요? 받은 링크를 열면 바로 참여할 수 있어요.</p>
      <section className="mt-6 flex flex-col gap-4">
        <SectionTitle>이렇게 진행돼요</SectionTitle>
        <ol className="grid gap-4 sm:grid-cols-3">
          {guide.map(([name, text], index) => (
            <li key={name} className={`p-6 ${panelClass}`}>
              <span className="flex size-9 items-center justify-center rounded-full bg-white font-bold text-deep">
                {index + 1}
              </span>
              <p className="mt-3 text-lg font-bold">{name}</p>
              <p className="mt-1.5 text-sm text-sub">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
