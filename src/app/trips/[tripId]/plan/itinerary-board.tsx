"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, buttonClass, Empty, ErrorText, SectionTitle } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatWon } from "@/lib/format";
import type { Itinerary, Place, Stay } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";
import { ItineraryEditor } from "./itinerary-editor";

type Props = {
  tripId: string;
  plans: Itinerary[];
  places: Place[];
  stays: Stay[];
  selectedId: string | null;
  headcount: number;
  preferred: "car" | "transit";
  dates: string[];
  canEdit: boolean;
};

const totalOf = (plan: Itinerary) => plan.cost_transport + plan.cost_stay + plan.cost_food + plan.cost_activity;

export function ItineraryBoard(props: Props) {
  const { tripId, plans, places, selectedId, headcount, canEdit } = props;
  const api = `/api/trips/${tripId}`;
  const { run, busy, error } = useAction();
  const [working, setWorking] = useState<"draft" | "generate" | null>(null);
  const [openId, setOpenId] = useState(selectedId ?? plans[0]?.id);
  // 새로 만들면 보던 일정이 목록에서 사라질 수 있음
  const open = plans.find((plan) => plan.id === openId) ?? plans[0];
  const latest = Math.max(0, ...plans.map((plan) => plan.version));

  async function make(how: "draft" | "generate") {
    setWorking(how);
    await run(async () => {
      const { itineraries } = await callApi<{ itineraries: Itinerary[] }>("POST", `${api}/itineraries/${how}`);
      setOpenId(itineraries[0]?.id);
    });
    setWorking(null);
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">일정을 비교하고 골라요</h1>
        <p className="mt-2 text-sub">희망 장소로 A, B, C 세 가지를 만들어요. 마음에 드는 것을 고쳐서 확정하면 돼요.</p>
      </div>
      {canEdit && (
        <div className="flex flex-col gap-3 rounded-xl bg-accent-soft p-5 sm:flex-row sm:items-center">
          <p className="mr-auto text-[15px] break-keep">
            {places.length === 0
              ? "희망 장소를 먼저 담아야 일정을 만들 수 있어요."
              : `담아 둔 장소 ${places.length}곳으로 만들어요. 다시 만들어도 확정한 일정은 남아 있어요.`}
          </p>
          {places.length === 0 ? (
            <Link href={`/trips/${tripId}/plan?step=3`} className={buttonClass("accent")}>
              장소 담으러 가기
            </Link>
          ) : (
            <>
              <button type="button" disabled={busy} onClick={() => make("draft")} className={buttonClass("accent")}>
                {working === "draft" ? "만드는 중..." : plans.length ? "다시 만들기" : "일정 만들기"}
              </button>
              <button type="button" disabled={busy} onClick={() => make("generate")} className={buttonClass("outline")}>
                {working === "generate" ? "AI가 만드는 중... (1분쯤)" : "AI로 만들기"}
              </button>
            </>
          )}
        </div>
      )}
      <ErrorText>{error}</ErrorText>

      {!open ? (
        <Empty>{canEdit ? "위의 버튼을 누르면 일정이 여기에 나와요." : "아직 만든 일정이 없어요."}</Empty>
      ) : (
        <>
          <section className="flex flex-col gap-4">
            <SectionTitle>일정 비교</SectionTitle>
            <ul className="grid gap-4 md:grid-cols-3">
              {plans.map((plan) => {
                const visits = plan.items.filter((item) => item.kind === "place").length;
                const moving = plan.items.reduce((sum, item) => sum + (item.travel_minutes ?? 0), 0);
                const on = plan.id === open.id;
                return (
                  <li
                    key={plan.id}
                    className={`flex flex-col gap-3 rounded-xl border p-5 ${on ? "border-ink" : "border-line"}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-lg font-bold">{plan.label}안</p>
                      <div className="flex gap-1.5">
                        {plan.version !== latest && <Badge kind="plain">이전에 만든 일정</Badge>}
                        {plan.id === selectedId && <Badge kind="ink">확정</Badge>}
                      </div>
                    </div>
                    <p className="font-bold break-words">{plan.title}</p>
                    <p className="text-sm break-keep text-sub">{plan.summary}</p>
                    <p className="mt-auto text-sm">
                      장소 {visits}곳 · 이동 약 {Math.round(moving / 6) / 10}시간
                    </p>
                    <p className="text-sm font-bold">
                      1인 약 {formatWon(Math.ceil(totalOf(plan) / headcount))}
                    </p>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setOpenId(plan.id)}
                      className={buttonClass(on ? "ink" : "outline")}
                    >
                      {on ? "아래에서 보는 중" : "자세히 보기"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          <ItineraryEditor key={open.id} {...props} plan={open} />
        </>
      )}
    </>
  );
}
