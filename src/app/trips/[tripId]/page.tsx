import type { Metadata } from "next";
import Link from "next/link";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { Icon } from "@/components/icons";
import { buttonClass, Card, Empty, Facts, PageTitle, panelClass, Photo, SectionTitle } from "@/components/ui";
import { todayInKorea, tripDays } from "@/lib/date";
import { formatMeeting, formatMinutes, formatWon } from "@/lib/format";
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

async function Overview({ supabase, trip, steps, members, me, base, canEdit, place }: TripContext) {
  const [places, stays, plan] = await Promise.all([
    loadPlaces(supabase, trip),
    loadStays(supabase, trip),
    loadSelectedItinerary(supabase, trip),
  ]);
  const stay = stays.find(({ id }) => id === trip.accommodation_id);
  const today = todayInKorea();
  const passed = tripDays(trip.start_date, today);
  const length = tripDays(trip.start_date, trip.end_date);
  const during = passed >= 1 && passed <= length;
  const name = place ?? trip.title;
  const title = passed < 1 ? `${name}까지 ${1 - passed}일` : during ? `${name}, ${passed}일째예요` : `${name}, 잘 다녀왔나요?`;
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
      <PageTitle
        title={title}
        sub={
          !place
            ? "여행지를 아직 안 정했어요. 지도에서 함께 골라 보세요."
            : step
              ? `계획 6단계 중 ${finished}단계를 마쳤어요.`
              : toBook.length
                ? "계획이 모두 끝났어요. 이제 예약만 챙기면 돼요."
                : "계획도 예약도 모두 끝났어요. 이제 떠나기만 하면 돼요."
        }
      >
        <Link href={during || !step ? `${base}/timeline` : `${base}/plan`} className={buttonClass("accent")}>
          {during ? "오늘 일정 보기" : !step ? "타임라인 보기" : canEdit ? "계획 이어서 하기" : "계획 보기"}
        </Link>
        {!step && (
          <Link href={`${base}/plan`} className={buttonClass("glass")}>
            {canEdit ? "계획 고치기" : "계획 보기"}
          </Link>
        )}
      </PageTitle>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-10">
          <section className="flex flex-col gap-4">
            <SectionTitle side={<More href={`${base}/timeline`}>전체 보기</More>}>
              {day === 1 ? "첫날은 이렇게 움직여요" : `${day}일차는 이렇게 움직여요`}
            </SectionTitle>
            {dayItems.length === 0 ? (
              <Empty>{plan ? "이날은 일정이 없어요." : "일정을 확정하면 여기에 보여요."}</Empty>
            ) : (
              <ol className={`px-4 sm:px-5 ${panelClass}`}>
                {dayItems.slice(0, 6).map((item) => {
                  const spot = spots.find(({ id }) => id === (item.place_id ?? item.accommodation_id));
                  return (
                    <li key={item.id} className="flex items-center gap-4 border-t border-line py-3.5 first:border-0">
                      <span className="w-12 shrink-0 font-semibold">{item.start_time?.slice(0, 5) ?? "--:--"}</span>
                      <Photo src={spot?.image_url} name={item.title} className="size-12" />
                      <span className="min-w-0">
                        <span className="block font-semibold break-words">{item.title}</span>
                        {item.duration_minutes ? (
                          <span className="block text-sm text-sub">{formatMinutes(item.duration_minutes)}</span>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="flex flex-col gap-4">
            <SectionTitle side={<span className="text-sm text-sub">{finished}/6</span>}>
              {step ? "계획 6단계" : "계획 6단계를 마쳤어요"}
            </SectionTitle>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {steps.map(({ step, status }) => (
                <li key={step}>
                  <Link
                    href={`${base}/plan?step=${step}`}
                    className={`flex min-h-14 items-center justify-between gap-2 px-5 transition-colors hover:border-white/50 ${panelClass}`}
                  >
                    <span className="font-semibold">
                      {step}. {STEP_NAMES[step - 1]}
                    </span>
                    {status === "done" ? (
                      <>
                        <Icon name="check" />
                        <span className="sr-only">완료</span>
                      </>
                    ) : (
                      <span className={`text-[13px] ${status === "needs_review" ? "text-warn" : "text-sub"}`}>
                        {STEP_STATUS[status]}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card title={todos.length ? `남은 일 ${todos.length}개` : "남은 일"}>
            {todos.length === 0 && <p className="text-sub">모두 끝났어요. 여행 갈 준비가 됐어요!</p>}
            <ul className="flex flex-col">
              {todos.map(([name, href]) => (
                <li key={href + name} className="border-t border-line first:border-0">
                  <Link href={href} className="flex items-center justify-between gap-3 py-3.5 font-medium">
                    {name}
                    <Icon name="next" className="size-4" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="한눈에 보기" side={<More href={`${base}/info`}>여행 정보</More>}>
            <Facts
              rows={[
                ["여행지", place ?? "미정"],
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
      </div>
    </>
  );
}

const More = ({ href, children }: { href: string; children: string }) => (
  <Link href={href} className="shrink-0 text-sm font-medium text-accent underline">
    {children}
  </Link>
);
