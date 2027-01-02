import type { Metadata } from "next";
import Link from "next/link";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { formatPeriod } from "@/lib/format";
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

function Plan(context: TripContext) {
  const { trip, steps, canEdit, query } = context;
  const asked = Number(query.step);
  const step =
    Number.isInteger(asked) && asked >= 1 && asked <= 6
      ? asked
      : (steps.find(({ status }) => status !== "done")?.step ?? 1);
  const Content = CONTENT[step - 1];
  const status = steps[step - 1]?.status;

  return (
    <>
      <StepBar base={context.base} steps={steps} current={step} />
      {status === "needs_review" && (
        <p className="rounded-[10px] bg-warn-soft px-4 py-3 text-sm font-medium break-keep">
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
      <ol className="grid grid-cols-6 gap-1.5 md:gap-3">
        {STEP_NAMES.map((name, index) => {
          const on = index + 1 === current;
          const status = steps[index]?.status ?? "not_started";
          const bar = on
            ? "border-ink"
            : { done: "border-accent", needs_review: "border-warn", in_progress: "border-sub", not_started: "border-line" }[status];
          return (
            <li key={name}>
              <Link
                href={`${base}/plan?step=${index + 1}`}
                aria-current={on ? "step" : undefined}
                className={`block border-t-4 pt-3 ${bar}`}
              >
                <span className="text-[13px] font-medium md:hidden" aria-hidden>
                  {index + 1}
                </span>
                <span className={`block text-[15px] max-md:sr-only ${on ? "font-bold" : "font-medium text-sub"}`}>
                  {index + 1}. {name}
                </span>
                <span
                  className={`mt-1 block text-[13px] font-medium max-md:sr-only ${
                    status === "needs_review" ? "text-warn" : status === "done" ? "text-accent" : "text-sub"
                  }`}
                >
                  {STEP_STATUS[status]}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 font-bold md:hidden">
        {current}단계 {STEP_NAMES[current - 1]}
      </p>
    </nav>
  );
}

// 초대 링크로 막 참여한 사람이 처음 보는 화면
function FirstVisit({ trip, members, me }: TripContext) {
  const owner = members.find((member) => member.role === "owner");
  return (
    <main className="mx-auto flex w-full max-w-[680px] flex-col gap-6 px-5 py-6 sm:py-14">
      <div className="rounded-xl bg-accent-soft px-5 py-4">
        <p className="text-[15px] font-bold break-words">{trip.title}에 참여했어요</p>
        <p className="mt-0.5 text-sm text-sub">
          {formatPeriod(trip.start_date, trip.end_date)}
          {owner && ` · 여행장 ${owner.name}`}
        </p>
      </div>
      <div>
        <h1 className="text-2xl font-bold sm:text-[30px]">내 조건을 알려주세요</h1>
        <p className="mt-2 text-sub">이동시간 비교와 일정 추천에 쓰여요. 나중에 바꿀 수 있어요.</p>
      </div>
      <ConditionsForm tripId={trip.id} saved={me} firstTime />
    </main>
  );
}
