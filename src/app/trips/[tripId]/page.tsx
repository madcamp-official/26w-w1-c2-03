import type { Metadata } from "next";
import Link from "next/link";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { Badge, buttonClass, Card, Facts } from "@/components/ui";
import { unwrap } from "@/lib/api/http";
import { todayInKorea, tripDays } from "@/lib/date";
import { formatMeeting, formatWon } from "@/lib/format";
import { loadPlaces, loadSelectedItinerary, loadStays } from "@/lib/trips/load";
import { STEP_NAMES, STEP_STATUS } from "@/lib/trips/types";

export const metadata: Metadata = { title: "여행 개요 | 모여" };

export default function OverviewPage(props: PageProps<"/trips/[tripId]">) {
  return (
    <TripScreen page={props} tab="">
      {(context) => <Overview {...context} />}
    </TripScreen>
  );
}

async function Overview({ supabase, trip, steps, members, me, base, canEdit }: TripContext) {
  const [destination, places, stays, plan] = await Promise.all([
    trip.destination_id
      ? supabase.from("destinations").select("name").eq("id", trip.destination_id).maybeSingle()
      : { data: null, error: null },
    loadPlaces(supabase, trip),
    loadStays(supabase, trip),
    loadSelectedItinerary(supabase, trip),
  ]);
  const place = unwrap(destination) as { name: string } | null;
  const stay = stays.find(({ id }) => id === trip.accommodation_id);
  const today = todayInKorea();
  const passed = tripDays(trip.start_date, today);
  const length = tripDays(trip.start_date, trip.end_date);
  const during = passed >= 1 && passed <= length;
  const dday = passed < 1 ? `D-${1 - passed}` : during ? `${passed}일째` : "다녀왔어요";
  const step = steps.find(({ status }) => status !== "done");
  const finished = steps.filter(({ status }) => status === "done").length;

  const spots = [...places, ...(stay ? [stay] : [])];
  const toBook = spots.filter(({ reservation_status: status }) => status === "needed" || status === "planned");
  const total = plan && plan.cost_transport + plan.cost_stay + plan.cost_food + plan.cost_activity;
  const day = during ? passed : 1;
  const dayItems = plan?.items.filter((item) => item.day === day) ?? [];

  const todos: [string, string][] = [
    ...(me.departure_place ? [] : [["내 출발지와 취향 적기", `${base}/plan?step=1`] as [string, string]]),
    ...(members.length < trip.headcount
      ? [[`아직 안 온 ${trip.headcount - members.length}명 초대하기`, `${base}/members`] as [string, string]]
      : []),
    ...(step
      ? [
          [
            `${step.step}단계 ${STEP_NAMES[step.step - 1]} ${step.status === "needs_review" ? "다시 확인하기" : canEdit ? "이어서 하기" : "보기"}`,
            `${base}/plan?step=${step.step}`,
          ] as [string, string],
        ]
      : []),
    ...(toBook.length ? [[`남은 예약 ${toBook.length}건 처리하기`, `${base}/reservations`] as [string, string]] : []),
  ];

  return (
    <>
      <div className="flex flex-col gap-4 rounded-2xl bg-accent p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-9">
        <div className="min-w-0">
          <p className="text-[40px] leading-tight font-bold">{dday}</p>
          <h1 className="mt-1 text-lg font-medium break-words">
            {place ? `${place.name}에서 함께하는 ${trip.title}` : "여행지를 아직 안 정했어요"}
          </h1>
        </div>
        <Link href={during ? `${base}/timeline` : `${base}/plan`} className={buttonClass("outline")}>
          {during ? "오늘 일정 보기" : step && canEdit ? "계획 이어서 하기" : "계획 보기"}
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="다음 할 일">
          {todos.length === 0 && <p className="text-sub">모두 끝났어요. 여행 갈 준비가 됐어요!</p>}
          <ul className="flex flex-col">
            {todos.map(([name, href]) => (
              <li key={href + name} className="border-t border-line first:border-0">
                <Link href={href} className="flex justify-between gap-3 py-3 font-medium">
                  <span>{name}</span>
                  <span aria-hidden className="text-sub">
                    ›
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="계획 진행" side={<Badge>{finished}/6 완료</Badge>}>
          <ul className="grid grid-cols-2 gap-2">
            {steps.map(({ step, status }) => (
              <li key={step}>
                <Link href={`${base}/plan?step=${step}`} className="block rounded-lg bg-soft px-3.5 py-2.5">
                  <span className="block text-sm font-bold">
                    {step}. {STEP_NAMES[step - 1]}
                  </span>
                  <span
                    className={`text-[13px] ${status === "done" ? "text-accent" : status === "needs_review" ? "text-warn" : "text-sub"}`}
                  >
                    {STEP_STATUS[status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={`${day}일차 일정`} side={<More href={`${base}/timeline`}>전체 보기</More>}>
          {dayItems.length === 0 ? (
            <p className="text-sub">{plan ? "이날은 일정이 없어요." : "일정을 확정하면 여기에 보여요."}</p>
          ) : (
            <ol className="flex flex-col gap-2.5">
              {dayItems.slice(0, 6).map((item) => (
                <li key={item.id} className="flex gap-3">
                  <span className="w-12 shrink-0 font-bold text-accent">{item.start_time?.slice(0, 5) ?? "--:--"}</span>
                  <span className="min-w-0 break-words">{item.title}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title="한눈에 보기" side={<More href={`${base}/info`}>여행 정보</More>}>
          <Facts
            rows={[
              ["여행지", place?.name ?? "미정"],
              ["숙소", stay?.name ?? "미정"],
              [
                "집합",
                trip.meeting_place
                  ? `${trip.meeting_place}${trip.meeting_at ? ` · ${formatMeeting(trip.meeting_at)}` : ""}`
                  : "미정",
              ],
              ["구성원", members.map((member) => member.name).join(", ")],
              ["남은 예약", `${toBook.length}건`],
              ["예상 비용", total === null ? "일정 확정 전" : `1인 약 ${formatWon(Math.ceil(total / trip.headcount))}`],
            ]}
          />
        </Card>
      </div>
    </>
  );
}

const More = ({ href, children }: { href: string; children: string }) => (
  <Link href={href} className="shrink-0 text-sm font-medium text-accent underline">
    {children}
  </Link>
);
