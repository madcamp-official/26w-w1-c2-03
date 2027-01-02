"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, buttonClass, Card, Chip, Empty, ErrorText, SectionTitle } from "@/components/ui";
import { MeetingForm } from "@/components/meeting-form";
import { callApi } from "@/lib/call-api";
import { formatMeeting, formatMinutes, formatWon, koreaDateTime } from "@/lib/format";
import type { Member, MemberRoute, RouteResult, Trip } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

type Mode = "transit" | "car";
const MODE_NAME = { transit: "대중교통", car: "자동차", mixed: "섞어서" };
const KIND = { train: "기차", express_bus: "고속버스", intercity_bus: "시외버스" };
const hour = (value: string) => koreaDateTime(value)[1];

export function RouteBoard({
  trip,
  members,
  canEdit,
}: {
  trip: Trip;
  members: Pick<Member, "user_id" | "name" | "is_me" | "departure_place">[];
  canEdit: boolean;
}) {
  const api = `/api/trips/${trip.id}`;
  const { run, busy, error } = useAction();
  const [view, setView] = useState<Mode>("transit");
  const [results, setResults] = useState<Partial<Record<Mode, RouteResult | string>>>({});
  const [working, setWorking] = useState(false);
  const missing = members.filter((member) => !member.departure_place);

  async function calculate() {
    setWorking(true);
    const ask = async (mode: Mode) => {
      const result = await callApi<RouteResult>("POST", `${api}/routes/calculate`, { mode }).catch(
        (reason: Error) => reason.message,
      );
      setResults((before) => ({ ...before, [mode]: result }));
    };
    await Promise.all([ask("transit"), ask("car")]);
    setWorking(false);
  }

  const result = results[view];
  return (
    <>
      <ErrorText>{error}</ErrorText>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="flex min-w-0 flex-col gap-4">
          <SectionTitle
            side={
              <button
                type="button"
                onClick={calculate}
                disabled={working || !trip.meeting_place}
                className={buttonClass("accent", "shrink-0")}
              >
                {working ? "계산하는 중..." : "경로 계산하기"}
              </button>
            }
          >
            가는 방법 비교
          </SectionTitle>
          {missing.length > 0 && (
            <p className="rounded-[16px] border border-warn/40 bg-panel backdrop-blur-xl text-warn px-4 py-3 text-sm font-medium break-keep">
              출발지를 안 적은 사람: {missing.map((member) => (member.is_me ? "나" : member.name)).join(", ")}.{" "}
              <Link href={`/trips/${trip.id}/plan?step=1`} className="underline">
                1단계에서 적기
              </Link>
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {(["transit", "car"] as const).map((mode) => (
              <Summary key={mode} mode={mode} result={results[mode]} />
            ))}
          </div>
          {!result && (
            <Empty>{trip.meeting_place ? "경로 계산하기를 누르면 구성원별 결과가 나와요." : "집합 장소를 먼저 정해 주세요."}</Empty>
          )}
          {(results.transit || results.car) && (
            <div className="flex gap-2">
              {(["transit", "car"] as const).map((mode) => (
                <Chip key={mode} on={view === mode} onClick={() => setView(mode)}>
                  {MODE_NAME[mode]} 자세히
                </Chip>
              ))}
            </div>
          )}
          {typeof result === "object" && (
            <ul className="flex flex-col gap-4">
              {result.routes.map((route) => (
                <RouteCard key={route.user_id} route={route} />
              ))}
              {result.excluded.map((person) => (
                <li key={person.user_id} className="rounded-[20px] border border-line bg-panel backdrop-blur-xl p-5 text-sm">
                  <b>{person.name}</b>
                  <p className="mt-1 break-keep text-sub">{person.reason.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-5">
          <Card title="집합 장소와 시각">
            {canEdit ? (
              <MeetingForm trip={trip} onSaved={() => setResults({})} />
            ) : (
              <p className="text-[15px]">
                {trip.meeting_place ?? "아직 정하지 않았어요"}
                {trip.meeting_at && ` · ${formatMeeting(trip.meeting_at)}`}
              </p>
            )}
          </Card>
          <Card title="우리의 이동수단">
            {canEdit ? (
              <div className="flex flex-wrap gap-2">
                {(["transit", "car", "mixed"] as const).map((mode) => (
                  <Chip
                    key={mode}
                    on={trip.transport_mode === mode}
                    onClick={() => {
                      if (!busy) run(() => callApi("PATCH", api, { transport_mode: mode }));
                    }}
                  >
                    {MODE_NAME[mode]}
                  </Chip>
                ))}
              </div>
            ) : (
              <p>{trip.transport_mode ? MODE_NAME[trip.transport_mode] : "아직 정하지 않았어요"}</p>
            )}
            <p className="text-[13px] break-keep text-sub">여행지 안에서 움직이는 시간을 어림할 때도 쓰여요.</p>
          </Card>
        </div>
      </div>
    </>
  );
}

function Summary({ mode, result }: { mode: Mode; result?: RouteResult | string }) {
  const routes = typeof result === "object" ? result.routes : [];
  const times = routes.map((route) => route.duration_minutes);
  const costs = routes.flatMap((route) => route.cost ?? []);
  return (
    <div className="rounded-[20px] border border-line bg-panel backdrop-blur-xl p-5">
      <p className="font-bold">{MODE_NAME[mode]}</p>
      {typeof result === "string" ? (
        <p className="mt-1 text-sm break-keep text-warn">{result}</p>
      ) : times.length === 0 ? (
        <p className="mt-1 text-sm text-sub">{result ? "계산할 수 있는 사람이 없어요" : "계산 전"}</p>
      ) : (
        <>
          <p className="mt-1 text-[26px] font-bold">
            평균 {formatMinutes(Math.round(times.reduce((sum, time) => sum + time, 0) / times.length))}
          </p>
          <p className="mt-1 text-sm text-sub">
            가장 오래 걸리는 사람 {formatMinutes(Math.max(...times))}
            {costs.length > 0 &&
              ` · ${mode === "car" ? "차 한 대" : "1인"} 평균 ${formatWon(
                Math.round(costs.reduce((sum, cost) => sum + cost, 0) / costs.length),
              )}`}
          </p>
        </>
      )}
    </div>
  );
}

function RouteCard({ route }: { route: MemberRoute }) {
  return (
    <li className="flex flex-col gap-3 rounded-[20px] border border-line bg-panel backdrop-blur-xl p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="min-w-0">
          <b>{route.name}</b>{" "}
          <span className="text-sm text-sub">
            {route.from}에서 {route.to}까지
          </span>
        </p>
        <p className="font-bold">
          {formatMinutes(route.duration_minutes)}
          {route.cost !== null && ` · ${formatWon(route.cost)}`}
        </p>
      </div>
      <p className="text-[13px] text-sub">{route.basis}</p>
      {route.timetables?.map((table) => (
        <details key={table.kind} className="border-t border-line pt-3">
          <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-[15px] font-medium">
            {KIND[table.kind]}
            <span className="text-sm text-sub">
              {table.options.length ? `${table.options.length}편` : table.failed ? "확인 못 함" : "없음"}
            </span>
            {table.is_reference && <Badge kind="warn">{table.timetable_date} 시간표 참고</Badge>}
          </summary>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm">
            {table.options.map((option) => (
              <li key={`${option.name}${option.depart_at}${option.from}`} className="flex flex-wrap justify-between gap-x-3">
                <span>
                  <b>
                    {hour(option.depart_at)} → {hour(option.arrive_at)}
                  </b>{" "}
                  {option.from}에서 {option.to}
                </span>
                <span className="text-sub">
                  {option.name} · {option.fare === null ? "요금 모름" : formatWon(option.fare)}
                </span>
              </li>
            ))}
          </ul>
          <a
            href={table.booking.url}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block text-sm font-medium text-accent underline"
          >
            {table.booking.name}에서 예매하기
          </a>
        </details>
      ))}
    </li>
  );
}
