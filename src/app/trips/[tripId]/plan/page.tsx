import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { PageTitle, panelClass } from "@/components/ui";
import { formatPeriod } from "@/lib/format";
import { tripDays } from "@/lib/date";
import { STEP_NAMES, STEP_STATUS, type Step } from "@/lib/trips/types";
import { ConditionsForm } from "./conditions-form";
import { DestinationStep } from "./destination-step";
import { ItineraryStep } from "./itinerary-step";
import { MembersStep } from "./members-step";
import { PlacesStep } from "./places-step";
import { RouteStep } from "./route-step";
import { StaysStep } from "./stays-step";
import { StepButtons } from "./step-buttons";

export const metadata: Metadata = { title: "여행 계획 | 모여" };

const justJoined = (query: TripContext["query"]) => query.joined === "1";

// 단계마다 보여줄 내용. 순서는 STEP_NAMES와 같음
const CONTENT = [MembersStep, DestinationStep, PlacesStep, StaysStep, ItineraryStep, RouteStep];

export default function PlanPage(props: PageProps<"/trips/[tripId]/plan">) {
  return (
    <TripScreen page={props} tab="/plan" bare={justJoined}>
      {(context) => (justJoined(context.query) ? <FirstVisit {...context} /> : <Plan {...context} />)}
    </TripScreen>
  );
}

// 단계마다의 큰 제목과 설명
function titleOf(step: number, { trip, place }: TripContext) {
  const nights = tripDays(trip.start_date, trip.end_date) - 1;
  return [
    ["누구와 떠날까요?", "출발지와 취향을 적으면 이동 부담을 비교해 드려요."],
    ["어디로 떠날까요?", "지도를 둘러보고 마음 가는 곳을 후보로 올려요. 투표는 한 사람이 한 표씩이에요."],
    [place ? `${place}에서 어디 갈까요?` : "가고 싶은 곳을 골라요", "여러 명이 고른 곳일수록 일정에 먼저 들어가요."],
    [
      "어디에서 묵을까요?",
      nights === 0
        ? "당일 여행이라 숙소 없이 다음으로 넘어가도 돼요."
        : `${trip.headcount}명이 ${nights}박 할 숙소를 비교하고 투표해요. 정하지 않고 넘어가도 괜찮아요.`,
    ],
    ["세 가지 일정을 비교해요", "희망 장소로 A, B, C 세 가지를 만들어요. 마음에 드는 안을 고쳐서 확정해요."],
    ["어디서 어떻게 모일까요?", "집합 장소를 정하면 각자 출발지에서 오는 방법을 비교해 드려요."],
  ][step - 1];
}

function Plan(context: TripContext) {
  const { trip, steps, canEdit, query } = context;
  const asked = Number(query.step);
  const step =
    Number.isInteger(asked) && asked >= 1 && asked <= 6
      ? asked
      : (steps.find(({ status }) => status !== "done")?.step ?? 1);
  const Content = CONTENT[step - 1];
  const status = steps[step - 1]?.status;
  const [title, sub] = titleOf(step, context);

  return (
    <>
      <PageTitle title={title} sub={sub} />
      <StepBar base={context.base} steps={steps} current={step} />
      {status === "needs_review" && (
        <p className="rounded-[16px] border border-warn/40 bg-panel backdrop-blur-xl text-warn px-4 py-3 text-sm font-medium break-keep">
          앞 단계의 내용이 바뀌었어요. 이 단계를 다시 확인하고 아래의 다음 버튼을 눌러 주세요.
        </p>
      )}
      <Content key={step} {...context} />
      <StepButtons
        key={`buttons-${step}`}
        tripId={trip.id}
        step={step}
        nextStatus={steps[step]?.status}
        canEdit={canEdit}
        blocked={
          step === 2 && !trip.destination_id
            ? "여행지를 확정하면 다음으로 갈 수 있어요."
            : step === 5 && !trip.itinerary_id
              ? "일정을 하나 확정하면 다음으로 갈 수 있어요."
              : ""
        }
      />
    </>
  );
}

function StepBar({ base, steps, current }: { base: string; steps: Step[]; current: number }) {
  return (
    <nav aria-label="계획 단계">
      <ol className="grid grid-cols-6 gap-1.5 lg:gap-0 lg:rounded-full lg:border lg:border-line lg:bg-panel lg:p-1.5 lg:backdrop-blur-xl">
        {STEP_NAMES.map((name, index) => {
          const on = index + 1 === current;
          const status = steps[index]?.status ?? "not_started";
          const review = status === "needs_review";
          return (
            <li key={name}>
              <Link
                href={`${base}/plan?step=${index + 1}`}
                aria-current={on ? "step" : undefined}
                className={`block lg:flex lg:min-h-11 lg:items-center lg:justify-center lg:gap-1.5 lg:rounded-full lg:text-sm ${
                  on ? "lg:bg-white lg:font-semibold lg:text-deep" : "lg:font-medium lg:hover:bg-white/10"
                }`}
              >
                {/* 좁은 화면에서는 가는 막대로 보임 */}
                <span aria-hidden className="block py-3 lg:hidden">
                  <span
                    className={`block h-1 rounded-full ${on ? "bg-white" : review ? "bg-warn" : status === "done" ? "bg-white/60" : "bg-white/25"}`}
                  />
                </span>
                {status === "done" && <Icon name="check" className="size-4 max-lg:hidden" />}
                {review && <span aria-hidden className={`size-2 rounded-full max-lg:hidden ${on ? "bg-deep" : "bg-warn"}`} />}
                <span className="max-lg:sr-only">
                  {index + 1}. {name}
                </span>
                <span className="sr-only">{STEP_STATUS[status]}</span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="text-sm font-semibold lg:hidden">
        6단계 중 {current}단계, {STEP_NAMES[current - 1]}
      </p>
    </nav>
  );
}

// 초대 링크로 막 참여한 사람이 처음 보는 화면
function FirstVisit({ trip, members, me }: TripContext) {
  const owner = members.find((member) => member.role === "owner");
  return (
    <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col gap-7 px-4 pt-10 pb-16 sm:pt-14">
      <p className="-mb-4 text-center text-sm font-medium break-words">
        {trip.title}에 참여했어요 · {formatPeriod(trip.start_date, trip.end_date)}
        {owner && ` · 여행장 ${owner.name}`}
      </p>
      <PageTitle title="내 조건을 알려주세요" sub="이동시간 비교와 일정 추천에 쓰여요. 나중에 바꿀 수 있어요." />
      <div className={`p-5 sm:p-8 ${panelClass}`}>
        <ConditionsForm tripId={trip.id} saved={me} firstTime />
      </div>
    </main>
  );
}
