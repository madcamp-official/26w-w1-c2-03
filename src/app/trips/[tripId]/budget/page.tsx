import type { Metadata } from "next";
import Link from "next/link";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { buttonClass, Card, Empty, PageTitle } from "@/components/ui";
import { formatWon } from "@/lib/format";
import { loadSelectedItinerary } from "@/lib/trips/load";
import { BudgetForm } from "./budget-form";

export const metadata: Metadata = { title: "예산 | 모여" };

export default function BudgetPage(props: PageProps<"/trips/[tripId]/budget">) {
  return (
    <TripScreen page={props} tab="/budget">
      {(context) => <Budget {...context} />}
    </TripScreen>
  );
}

async function Budget({ supabase, trip, base, canEdit }: TripContext) {
  const plan = await loadSelectedItinerary(supabase, trip);
  if (!plan) {
    return (
      <Empty>
        <p className="text-lg font-bold text-ink">아직 확정한 일정이 없어요</p>
        <p className="mt-2 mb-5">일정을 확정하면 예상 비용을 보여드려요.</p>
        <Link href={`${base}/plan?step=5`} className={buttonClass("accent")}>
          일정 정하러 가기
        </Link>
      </Empty>
    );
  }
  const costs = [
    ["교통", plan.cost_transport],
    ["숙소", plan.cost_stay],
    ["식사", plan.cost_food],
    ["활동", plan.cost_activity],
  ] as const;
  const total = costs.reduce((sum, [, cost]) => sum + cost, 0);
  const most = Math.max(1, ...costs.map(([, cost]) => cost));

  return (
    <>
      <PageTitle
        title={`한 사람에 ${formatWon(Math.ceil(total / trip.headcount))}`}
        sub={`${trip.headcount}명이면 모두 ${formatWon(total)}이에요. 확정한 일정으로 어림한 금액이니 알게 된 가격으로 고쳐 주세요.`}
      />
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card title="항목별 금액">
          <ul className="flex flex-col gap-4">
            {costs.map(([name, cost]) => (
              <li key={name}>
                <div className="flex justify-between gap-3">
                  <span className="font-medium">{name}</span>
                  <span>
                    <b>{formatWon(cost)}</b>{" "}
                    <span className="text-sm text-sub">(1인 {formatWon(Math.ceil(cost / trip.headcount))})</span>
                  </span>
                </div>
                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-fill">
                  <div className="h-full rounded-full bg-white" style={{ width: `${(cost / most) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        {canEdit && (
          <Card title="금액 고치기">
            <BudgetForm key={JSON.stringify(costs)} tripId={trip.id} plan={plan} headcount={trip.headcount} />
          </Card>
        )}
      </div>
    </>
  );
}
