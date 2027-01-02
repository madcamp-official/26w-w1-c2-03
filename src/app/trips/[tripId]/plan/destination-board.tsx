"use client";

import { useState, type FormEvent } from "react";
import { Badge, buttonClass, Card, Chip, Empty, ErrorText, inputClass, SectionTitle } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatMinutes, formatWon } from "@/lib/format";
import type { RegionIdea } from "@/lib/geo/popular";
import type { RouteResult } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

type Candidate = {
  id: string;
  name: string;
  description: string | null;
  voters: { name: string; is_me: boolean }[];
  average_km: number | null;
  max_km: number | null;
};
type Idea = Pick<RegionIdea, "name" | "description"> & Partial<RegionIdea> & { source?: "ai" };

const distanceText = ({ average_km, max_km }: { average_km?: number | null; max_km?: number | null }) =>
  average_km == null || max_km == null
    ? ""
    : `출발지에서 평균 ${average_km}km, 가장 먼 사람 ${max_km}km (직선거리)`;

export function DestinationBoard({
  tripId,
  candidates,
  selectedId,
  hasLaterPlans,
  memberCount,
  missingDepartures,
  ideas,
  regionNames,
  canEdit,
}: {
  tripId: string;
  candidates: Candidate[];
  selectedId: string | null;
  hasLaterPlans: boolean;
  memberCount: number;
  missingDepartures: number;
  ideas: RegionIdea[];
  regionNames: string[];
  canEdit: boolean;
}) {
  const api = `/api/trips/${tripId}`;
  const { run, busy, error } = useAction();
  const [name, setName] = useState("");
  const [lucky, setLucky] = useState("");
  const selected = candidates.find((candidate) => candidate.id === selectedId);
  const voted = candidates.reduce((sum, candidate) => sum + candidate.voters.length, 0);
  const most = Math.max(0, ...candidates.map((candidate) => candidate.voters.length));
  const leaders = candidates.filter((candidate) => most > 0 && candidate.voters.length === most);

  const addIdea = ({ name, description, source = undefined }: Idea) =>
    run(() => callApi("POST", `${api}/destinations`, { name, description, ...(source && { source }) }));

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const wanted = name.trim();
    const ok = await run(async () => {
      if (!wanted) throw new Error("여행지 이름을 적어 주세요.");
      if (candidates.some((candidate) => candidate.name === wanted)) throw new Error("이미 후보에 있는 여행지예요.");
      await callApi("POST", `${api}/destinations`, { name: wanted });
    });
    if (ok) setName("");
  }

  function confirmPlace(candidate: Candidate) {
    const changing = selectedId !== null;
    if (
      changing &&
      hasLaterPlans &&
      !window.confirm("여행지를 바꾸면 확정한 숙소와 일정이 풀려요. 바꿀까요?")
    ) {
      return;
    }
    run(() =>
      callApi("PATCH", api, {
        destination_id: candidate.id,
        ...(changing && { accommodation_id: null, itinerary_id: null }),
      }),
    );
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">어디로 떠날까요?</h1>
        <p className="mt-2 text-sub">후보를 모아 한 사람이 한 표씩 투표하고, 마지막에 하나로 확정해요.</p>
      </div>
      {selected && (
        <div className="rounded-xl bg-accent-soft px-5 py-4">
          <p className="text-lg font-bold">확정한 여행지: {selected.name}</p>
          <p className="mt-1 text-sm text-sub">다른 곳으로 바꾸면 뒤 단계는 다시 확인해야 해요.</p>
        </div>
      )}
      <ErrorText>{error}</ErrorText>

      <div className="grid gap-8 xl:grid-cols-[1fr_400px] xl:items-start">
        <section className="flex min-w-0 flex-col gap-4">
          <SectionTitle
            side={
              <Badge>
                {memberCount}명 중 {voted}명 투표
              </Badge>
            }
          >
            여행지 후보 {candidates.length}곳
          </SectionTitle>
          {candidates.length === 0 && (
            <Empty>아직 후보가 없어요. {canEdit ? "추천에서 고르거나 직접 추가해 보세요." : "후보가 추가되면 투표할 수 있어요."}</Empty>
          )}
          <ul className="grid gap-4 md:grid-cols-2">
            {candidates.map((candidate) => {
              const mine = candidate.voters.some((voter) => voter.is_me);
              const chosen = candidate.id === selectedId;
              return (
                <li
                  key={candidate.id}
                  className={`flex flex-col gap-3 rounded-xl border p-5 ${chosen ? "border-accent" : "border-line"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="min-w-0 text-xl font-bold break-words">{candidate.name}</h3>
                    <div className="flex shrink-0 gap-1.5">
                      {chosen && <Badge kind="ink">확정</Badge>}
                      {!chosen && leaders.includes(candidate) && <Badge>{leaders.length > 1 ? "공동 1위" : "1위"}</Badge>}
                    </div>
                  </div>
                  {candidate.description && <p className="text-[15px] break-keep text-sub">{candidate.description}</p>}
                  {distanceText(candidate) && <p className="text-[13px] text-sub">{distanceText(candidate)}</p>}
                  <div className="mt-auto">
                    <div className="h-2 overflow-hidden rounded-full bg-fill">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${(candidate.voters.length / memberCount) * 100}%` }}
                      />
                    </div>
                    <p className="mt-2 text-sm">
                      <b>{candidate.voters.length}표</b>
                      <span className="text-sub">
                        {candidate.voters.length > 0 &&
                          ` · ${candidate.voters.map((voter) => (voter.is_me ? "나" : voter.name)).join(", ")}`}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      aria-pressed={mine}
                      onClick={() =>
                        run(() =>
                          mine
                            ? callApi("DELETE", `${api}/destination-vote`)
                            : callApi("PUT", `${api}/destination-vote`, { destination_id: candidate.id }),
                        )
                      }
                      className={buttonClass(mine ? "ink" : "outline", "flex-1")}
                    >
                      {mine ? "투표 취소" : "투표하기"}
                    </button>
                    {canEdit && !chosen && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => confirmPlace(candidate)}
                        className={buttonClass("accent", "flex-1")}
                      >
                        이곳으로 확정
                      </button>
                    )}
                  </div>
                  {canEdit && !chosen && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (candidate.voters.length && !window.confirm(`${candidate.name} 후보와 받은 표를 지울까요?`)) return;
                        run(() => callApi("DELETE", `${api}/destinations/${candidate.id}`));
                      }}
                      className="cursor-pointer self-start text-sm text-sub underline"
                    >
                      후보에서 빼기
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {candidates.length > 1 && !selected && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-soft px-5 py-4">
              <p className="mr-auto text-[15px]" role="status">
                {lucky ? (
                  <>
                    오늘의 뽑기 결과는 <b>{lucky}</b>!
                  </>
                ) : (
                  "정하기 어렵다면 후보 중에서 뽑아 보세요."
                )}
              </p>
              <button
                type="button"
                onClick={() => setLucky(candidates[Math.floor(Math.random() * candidates.length)].name)}
                className={buttonClass("outline")}
              >
                {lucky ? "다시 뽑기" : "랜덤 뽑기"}
              </button>
            </div>
          )}
          {candidates.length > 0 && (
            <TravelCompare tripId={tripId} candidates={candidates} missingDepartures={missingDepartures} />
          )}
        </section>

        {canEdit && (
          <div className="flex min-w-0 flex-col gap-5">
            <Card title="후보 직접 추가">
              <form onSubmit={add} className="flex gap-2">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={50}
                  list="region-names"
                  placeholder="예: 강릉"
                  aria-label="여행지 이름"
                  className={inputClass}
                />
                <datalist id="region-names">
                  {regionNames.map((region) => (
                    <option key={region} value={region} />
                  ))}
                </datalist>
                <button type="submit" disabled={busy} className={buttonClass("ink", "shrink-0")}>
                  추가
                </button>
              </form>
            </Card>
            <Ideas tripId={tripId} ideas={ideas} taken={candidates.map(({ name }) => name)} busy={busy} onAdd={addIdea} missing={missingDepartures} />
          </div>
        )}
      </div>
    </>
  );
}

// 추천: 처음에는 출발지 거리로 고른 목록, 버튼을 누르면 AI가 고른 목록
function Ideas({
  tripId,
  ideas,
  taken,
  busy,
  onAdd,
  missing,
}: {
  tripId: string;
  ideas: RegionIdea[];
  taken: string[];
  busy: boolean;
  onAdd: (idea: Idea) => void;
  missing: number;
}) {
  const [start, setStart] = useState(0);
  const [ai, setAi] = useState<Idea[] | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const fromAi = ai?.filter((idea) => !taken.includes(idea.name));
  const shown: Idea[] = fromAi ?? ideas.slice(start, start + 4);

  async function askAi() {
    setAsking(true);
    setError("");
    try {
      const { items } = await callApi<{ items: Idea[] }>("POST", `/api/trips/${tripId}/destinations/recommend`);
      setAi(items);
    } catch (reason) {
      setError((reason as Error).message);
    }
    setAsking(false);
  }

  return (
    <Card title={fromAi ? "AI가 고른 여행지" : "이런 곳은 어때요?"}>
      <p className="text-sm break-keep text-sub">
        {fromAi
          ? "구성원의 조건을 보고 AI가 골랐어요."
          : "한 사람만 너무 멀지 않은 순서로 보여드려요."}
        {!fromAi && missing > 0 && ` 출발지를 안 적은 ${missing}명은 빠져 있어요.`}
      </p>
      <ul className="flex flex-col">
        {shown.map((idea) => (
          <li key={idea.name} className="flex items-center justify-between gap-3 border-t border-line py-3">
            <div className="min-w-0">
              <p className="font-bold">{idea.name}</p>
              <p className="text-sm break-keep text-sub">{idea.description}</p>
              {idea.average_km != null && (
                <p className="text-[13px] text-sub">
                  평균 {idea.average_km}km · 가장 먼 사람 {idea.max_km}km
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAdd(idea)}
              aria-label={`${idea.name} 후보에 추가`}
              className={buttonClass("outline", "shrink-0 px-4")}
            >
              추가
            </button>
          </li>
        ))}
      </ul>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => (fromAi ? setAi(null) : setStart(start + 8 > ideas.length ? 0 : start + 4))}
          className={buttonClass("outline", "flex-1")}
        >
          {fromAi ? "거리순 추천 보기" : "다른 곳 보기"}
        </button>
        <button type="button" onClick={askAi} disabled={asking} className={buttonClass("outline", "flex-1")}>
          {asking ? "AI가 고르는 중..." : "AI에게 추천받기"}
        </button>
      </div>
    </Card>
  );
}

// 후보마다 구성원의 이동시간과 교통비를 비교
function TravelCompare({
  tripId,
  candidates,
  missingDepartures,
}: {
  tripId: string;
  candidates: Candidate[];
  missingDepartures: number;
}) {
  const [mode, setMode] = useState<"transit" | "car">("transit");
  const [results, setResults] = useState<Record<string, RouteResult | string>>({});
  const [working, setWorking] = useState(false);

  async function calculate() {
    setWorking(true);
    // 한꺼번에 부르면 시간표 서버가 막을 수 있어서 한 곳씩 물어봄
    for (const candidate of candidates) {
      const result = await callApi<RouteResult>("POST", `/api/trips/${tripId}/routes/calculate`, {
        mode,
        destination_id: candidate.id,
      }).catch((reason: Error) => reason.message);
      setResults((before) => ({ ...before, [`${mode}:${candidate.id}`]: result }));
    }
    setWorking(false);
  }

  const shown = candidates.filter((candidate) => results[`${mode}:${candidate.id}`]);
  return (
    <Card title="이동시간과 교통비 비교">
      <div className="flex flex-wrap items-center gap-2">
        <Chip on={mode === "transit"} onClick={() => setMode("transit")}>
          대중교통
        </Chip>
        <Chip on={mode === "car"} onClick={() => setMode("car")}>
          자동차
        </Chip>
        <button type="button" onClick={calculate} disabled={working} className={buttonClass("ink", "sm:ml-auto")}>
          {working ? "계산하는 중..." : "후보별로 계산하기"}
        </button>
      </div>
      <p className="text-sm break-keep text-sub">
        {mode === "transit"
          ? "기차와 버스 시간표 기준, 어른 1명 편도예요. 역이나 터미널까지 가는 시간은 빠져 있어요."
          : "지금 교통 상황 기준, 차 한 대의 통행료와 기름값이에요."}
        {missingDepartures > 0 && ` 출발지를 안 적은 ${missingDepartures}명은 계산할 수 없어요.`}
      </p>
      <ul className="flex flex-col">
        {shown.map((candidate) => {
          const result = results[`${mode}:${candidate.id}`];
          return (
            <li key={candidate.id} className="border-t border-line py-3">
              <p className="font-bold">{candidate.name}</p>
              {typeof result === "string" ? (
                <p className="text-sm text-warn">{result}</p>
              ) : (
                <ul className="mt-1.5 flex flex-col gap-1 text-sm">
                  {result.routes.map((route) => (
                    <li key={route.user_id} className="flex justify-between gap-3">
                      <span className="min-w-0 truncate">
                        {route.name} <span className="text-sub">({route.from})</span>
                      </span>
                      <span className="shrink-0 font-medium">
                        {formatMinutes(route.duration_minutes)}
                        {route.cost !== null && ` · ${formatWon(route.cost)}`}
                      </span>
                    </li>
                  ))}
                  {result.excluded.map((person) => (
                    <li key={person.user_id} className="flex justify-between gap-3 text-sub">
                      <span className="shrink-0">{person.name}</span>
                      <span className="text-right break-keep">{person.reason.message}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
