import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { Badge, buttonClass, Loading } from "@/components/ui";
import { unwrap } from "@/lib/api/http";
import { todayInKorea, tripDays } from "@/lib/date";
import { formatNights, formatPeriod } from "@/lib/format";
import { requirePageUser } from "@/lib/page-user";
import { listTrips, type Period } from "@/lib/trips/list";

export const metadata: Metadata = { title: "내 여행 | 모여" };

type Props = PageProps<"/dashboard">;
type Trip = Awaited<ReturnType<typeof listTrips>>[number];

const SECTIONS: [Period, string, string][] = [
  ["ongoing", "진행 중인 여행", "진행 중"],
  ["upcoming", "예정된 여행", "예정"],
  ["past", "지난 여행", "지난 여행"],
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

  return (
    <>
      <SiteHeader next="/dashboard" />
      <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-7 px-5 py-6 sm:py-10">
        <h1 className="text-2xl font-bold sm:text-[32px]">내 여행</h1>
        {trips.length === 0 ? (
          <FirstTrip />
        ) : (
          <>
            <div className="flex flex-col gap-5 rounded-2xl bg-accent-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:px-9 sm:py-8">
              <div>
                <p className="text-[22px] font-bold">새로운 여행을 준비하나요?</p>
                <p className="mt-1.5 text-[15px] text-sub">
                  여행명과 날짜, 인원만 정하면 바로 초대할 수 있어요.
                </p>
              </div>
              <Link href="/trips/new" className={buttonClass("accent")}>
                새 여행 만들기
              </Link>
            </div>

            <nav aria-label="여행 골라 보기" className="flex flex-wrap gap-2">
              {FILTERS.map(([key, name, match]) => {
                const on = key === current[0];
                return (
                  <Link
                    key={key}
                    href={key === "all" ? "/dashboard" : `/dashboard?show=${key}`}
                    scroll={false}
                    aria-current={on ? "true" : undefined}
                    className={`flex min-h-9 items-center rounded-full border px-3.5 text-sm font-medium ${
                      on ? "border-ink bg-ink text-white" : "border-line bg-white text-sub"
                    }`}
                  >
                    {name} {trips.filter(match).length}
                  </Link>
                );
              })}
            </nav>

            {shown.length === 0 && (
              <p className="rounded-xl bg-soft px-5 py-10 text-center text-sub">
                여기에 해당하는 여행이 없어요.
              </p>
            )}
            {SECTIONS.map(([period, title, badge]) => {
              const group = shown.filter((trip) => trip.period === period);
              if (group.length === 0) return null;
              // 지난 여행은 최근에 다녀온 것부터
              if (period === "past") group.reverse();
              return (
                <section key={period}>
                  <h2 className="text-xl font-bold">{title}</h2>
                  <ul className="mt-4 grid gap-6 md:grid-cols-2">
                    {group.map((trip) => (
                      <TripCard key={trip.id} trip={trip} owner={ownerOf(trip)} badge={badge} today={today} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}
      </main>
    </>
  );
}

function TripCard({ trip, owner, badge, today }: { trip: Trip; owner: string; badge: string; today: string }) {
  const step = trip.steps.find(({ status }) => status !== "done")?.step;
  const canEdit = trip.my_role !== "viewer";
  const big = {
    upcoming: `D-${tripDays(today, trip.start_date) - 1}`,
    ongoing: `${tripDays(trip.start_date, today)}일째`,
    past: "다녀왔어요",
  }[trip.period];

  return (
    <li className="overflow-hidden rounded-xl border border-line">
      <div
        className={`flex h-[120px] flex-col justify-center px-5 ${
          trip.period === "ongoing"
            ? "bg-accent text-white"
            : trip.period === "past"
              ? "bg-soft text-sub"
              : "bg-accent-soft text-accent"
        }`}
      >
        <p className="text-[32px] leading-tight font-bold">{big}</p>
        <p className="mt-1 truncate text-[15px] font-medium">
          {trip.destination?.name ?? "여행지를 아직 안 정했어요"}
        </p>
      </div>
      <div className="flex flex-col gap-2.5 p-5">
        <div className="flex gap-1.5">
          <Badge kind={isMine(trip) ? "accent" : "plain"}>
            {isMine(trip) ? "내가 만든 여행" : "초대받은 여행"}
          </Badge>
          <Badge kind={trip.period === "ongoing" ? "ink" : "plain"}>{badge}</Badge>
        </div>
        <h3 className="text-lg font-bold break-words">
          <Link href={`/trips/${trip.id}`}>{trip.title}</Link>
        </h3>
        <p className="text-sm text-sub">
          {formatPeriod(trip.start_date, trip.end_date)} · {formatNights(trip.start_date, trip.end_date)}
        </p>
        <div className="flex justify-between gap-3 text-sm font-medium">
          <p className="min-w-0 truncate">
            여행장 {owner} · {trip.headcount}명 중 {trip.member_count}명 참여
          </p>
          <p className="shrink-0 text-accent">{step ? `${step}/6단계 진행 중` : "계획 완료"}</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/trips/${trip.id}`} className={buttonClass("ink", "flex-1")}>
            여행 열기
          </Link>
          <Link
            href={trip.period === "upcoming" ? `/trips/${trip.id}/plan` : `/trips/${trip.id}/timeline`}
            className={buttonClass("outline", "flex-1")}
          >
            {trip.period !== "upcoming" ? "일정 보기" : canEdit ? "계획 이어서 하기" : "계획 보기"}
          </Link>
        </div>
      </div>
    </li>
  );
}

function FirstTrip() {
  const guide = [
    ["여행 만들기", "여행명, 날짜, 인원을 입력해요"],
    ["구성원 초대", "링크를 보내면 각자 출발지와 취향을 적어요"],
    ["함께 계획", "투표로 정하고 AI 일정을 골라요"],
  ];
  return (
    <>
      <div className="flex flex-col items-center gap-5 rounded-2xl bg-accent-soft px-5 py-12 text-center sm:py-14">
        <h2 className="text-[22px] font-bold break-keep sm:text-[28px]">
          아직 여행이 없어요. 첫 여행을 만들어 볼까요?
        </h2>
        <p className="break-keep text-sub">여행명과 날짜, 인원만 정하면 여행 공간이 만들어져요.</p>
        <Link href="/trips/new" className={buttonClass("accent")}>
          새 여행 만들기
        </Link>
        <p className="text-sm break-keep text-sub">초대받았나요? 받은 링크를 열면 바로 참여할 수 있어요.</p>
      </div>
      <section>
        <h2 className="text-xl font-bold">이렇게 진행돼요</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3 sm:gap-6">
          {guide.map(([name, text], index) => (
            <li key={name} className="rounded-xl border border-line p-5">
              <span className="flex size-9 items-center justify-center rounded-full bg-accent font-bold text-white">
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
