"use client";

import { useState, type FormEvent } from "react";
import { Backdrop } from "@/components/backdrop";
import { buttonClass, Card, Chip, ErrorText, inputClass, panelClass, SectionTitle } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatMinutes, formatWon, withRo } from "@/lib/format";
import { landmarkOf, photoOf } from "@/lib/geo/landmarks";
import type { RegionIdea } from "@/lib/geo/popular";
import type { RouteResult } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";
import { DestinationList, type DestinationCandidate } from "./destination-list";
import { DestinationMap, type MapRegion } from "./destination-map";

type Idea = Pick<RegionIdea, "name" | "description"> & Partial<RegionIdea> & { source?: "ai" };

export function DestinationBoard({
  tripId,
  candidates,
  selectedId,
  hasLaterPlans,
  memberCount,
  missingDepartures,
  ideas,
  regionNames,
  land,
  regions,
  canEdit,
}: {
  tripId: string;
  candidates: DestinationCandidate[];
  selectedId: string | null;
  hasLaterPlans: boolean;
  memberCount: number;
  missingDepartures: number;
  ideas: RegionIdea[];
  regionNames: string[];
  land: string[];
  regions: MapRegion[];
  canEdit: boolean;
}) {
  const api = `/api/trips/${tripId}`;
  const { run, busy, error } = useAction();
  const [name, setName] = useState("");
  const [lucky, setLucky] = useState("");
  const [adding, setAdding] = useState(false);
  const [active, setActive] = useState<string | null>(null); // 지도에서 보고 있는 지역
  const [before, setBefore] = useState<string | null>(null); // 바로 전에 보던 지역
  const selected = candidates.find((candidate) => candidate.id === selectedId);
  const voted = candidates.reduce((sum, candidate) => sum + candidate.voters.length, 0);

  const addIdea = ({ name, description, source = undefined }: Idea) =>
    run(() => callApi("POST", `${api}/destinations`, { name, ...(description && { description }), ...(source && { source }) }));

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

  function confirmPlace(candidate: DestinationCandidate) {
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

  const vote = (candidate: DestinationCandidate) =>
    run(() =>
      candidate.voters.some((voter) => voter.is_me)
        ? callApi("DELETE", `${api}/destination-vote`)
        : callApi("PUT", `${api}/destination-vote`, { destination_id: candidate.id }),
    );

  function look(name: string) {
    if (name === active) return;
    setBefore(active);
    setActive(name);
  }

  // 표가 가장 많은 곳이 하나일 때만 아래에 큰 확정 버튼을 보여줌
  const most = Math.max(0, ...candidates.map((candidate) => candidate.voters.length));
  const leaders = candidates.filter((candidate) => most > 0 && candidate.voters.length === most);
  const leader = leaders.length === 1 && leaders[0].id !== selectedId ? leaders[0] : null;
  const myVote = candidates.find((candidate) => candidate.voters.some((voter) => voter.is_me));

  return (
    <>
      {/* 고른 지역의 사진이 화면 배경이 됨. 앞의 사진을 남겨 두어야 부드럽게 바뀜 */}
      {before && active && <Backdrop key={before} region={before} size="tall" />}
      {active && <Backdrop key={active} region={active} size="tall" fade />}
      {!active && <Backdrop region={selected?.name} size="tall" />}

      <ErrorText>{error}</ErrorText>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <DestinationMap
          land={land}
          regions={regions}
          votes={Object.fromEntries(candidates.map(({ name, voters }) => [name, voters.length]))}
          active={active}
          onActive={look}
          onClear={() => setActive(null)}
        >
          {active && (
            <LandmarkCard
              name={active}
              candidate={candidates.find((candidate) => candidate.name === active)}
              canEdit={canEdit}
              busy={busy}
              onAdd={() =>
                addIdea({ name: active, description: ideas.find((idea) => idea.name === active)?.description ?? landmarkOf(active)?.line ?? "" })
              }
              onVote={vote}
            />
          )}
        </DestinationMap>

        <div className="flex min-w-0 flex-col gap-5">
          <Card
            title="여행지 투표"
            side={
              <span className="shrink-0 text-sm text-sub">
                {memberCount}명 중 {voted}명 참여
              </span>
            }
          >
            {candidates.length === 0 ? (
              <p className="py-4 text-center text-sub">
                아직 후보가 없어요. {canEdit ? "지도에서 마음 가는 곳을 올려 보세요." : "후보가 올라오면 투표할 수 있어요."}
              </p>
            ) : (
              <DestinationList
                candidates={candidates}
                selectedId={selectedId}
                memberCount={memberCount}
                canEdit={canEdit}
                busy={busy}
                onVote={vote}
                onConfirm={confirmPlace}
                onRemove={(candidate) => {
                  if (candidate.voters.length && !window.confirm(`${candidate.name} 후보와 받은 표를 지울까요?`)) return;
                  run(() => callApi("DELETE", `${api}/destinations/${candidate.id}`));
                }}
                onLook={(name) => regions.some((region) => region.name === name) && look(name)}
              />
            )}
            <div className="flex flex-wrap gap-2 empty:hidden">
              {canEdit && (
                <button type="button" aria-expanded={adding} onClick={() => setAdding(!adding)} className={buttonClass("outline", "min-h-10 px-4 text-sm")}>
                  {adding ? "닫기" : "+ 후보 추가"}
                </button>
              )}
              {candidates.length > 1 && !selected && (
                <button
                  type="button"
                  onClick={() => setLucky(candidates[Math.floor(Math.random() * candidates.length)].name)}
                  className={buttonClass("outline", "min-h-10 px-4 text-sm")}
                >
                  {lucky ? "다시 뽑기" : "랜덤 뽑기"}
                </button>
              )}
            </div>
            <p role="status" className="text-sm empty:hidden">
              {lucky && `오늘의 뽑기 결과는 ${lucky}!`}
            </p>
            {adding && canEdit && (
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
                <button type="submit" disabled={busy} className={buttonClass("accent", "shrink-0")}>
                  추가
                </button>
              </form>
            )}
            {canEdit && leader && (
              <button type="button" disabled={busy} onClick={() => confirmPlace(leader)} className={buttonClass("accent")}>
                {withRo(leader.name)} 확정
              </button>
            )}
            {myVote && (
              <button type="button" disabled={busy} onClick={() => vote(myVote)} className={buttonClass("glass")}>
                다시 투표하기
              </button>
            )}
          </Card>
          {canEdit && (
            <Ideas tripId={tripId} ideas={ideas} taken={candidates.map(({ name }) => name)} busy={busy} onAdd={addIdea} missing={missingDepartures} />
          )}
        </div>
      </div>
      {candidates.length > 0 && (
        <TravelCompare tripId={tripId} candidates={candidates} missingDepartures={missingDepartures} />
      )}
    </>
  );
}

// 지도에서 고른 지역의 사진 카드
function LandmarkCard({
  name,
  candidate,
  canEdit,
  busy,
  onAdd,
  onVote,
}: {
  name: string;
  candidate?: DestinationCandidate;
  canEdit: boolean;
  busy: boolean;
  onAdd: () => void;
  onVote: (candidate: DestinationCandidate) => void;
}) {
  const landmark = landmarkOf(name);
  const mine = candidate?.voters.some((voter) => voter.is_me);
  return (
    <div
      className="flex min-h-[250px] flex-col justify-end gap-0.5 overflow-hidden rounded-[20px] border-2 border-white bg-[#31474f] bg-cover bg-center p-5 shadow-2xl"
      style={{
        backgroundImage: `linear-gradient(180deg, rgb(11 18 21 / 0.05) 20%, rgb(11 18 21 / 0.85) 75%), url("${photoOf(name)}")`,
      }}
    >
      <p className="text-[28px] leading-tight font-bold">{name}</p>
      <p className="font-semibold">{landmark?.spot}</p>
      <p className="text-sm font-medium">{landmark?.line ?? candidate?.description}</p>
      {candidate ? (
        <button type="button" disabled={busy} onClick={() => onVote(candidate)} className={buttonClass(mine ? "glass" : "accent", "mt-3 self-start")}>
          {mine ? "투표 취소" : "투표하기"}
        </button>
      ) : (
        canEdit && (
          <button type="button" disabled={busy} onClick={onAdd} className={buttonClass("accent", "mt-3 self-start")}>
            후보로 올리기
          </button>
        )
      )}
    </div>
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
  candidates: DestinationCandidate[];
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
    <section className="flex flex-col gap-4">
      <SectionTitle>이동시간과 교통비</SectionTitle>
      <div className="flex flex-wrap items-center gap-2">
        <Chip on={mode === "transit"} onClick={() => setMode("transit")}>
          대중교통
        </Chip>
        <Chip on={mode === "car"} onClick={() => setMode("car")}>
          자동차
        </Chip>
        <button type="button" onClick={calculate} disabled={working} className={buttonClass("accent")}>
          {working ? "계산하는 중..." : "후보별로 계산하기"}
        </button>
      </div>
      <p className="text-sm break-keep text-sub">
        {mode === "transit"
          ? "기차와 버스 시간표 기준, 어른 1명 편도예요. 역이나 터미널까지 가는 시간은 빠져 있어요."
          : "지금 교통 상황 기준, 차 한 대의 통행료와 기름값이에요."}
        {missingDepartures > 0 && ` 출발지를 안 적은 ${missingDepartures}명은 계산할 수 없어요.`}
      </p>
      <ul className="grid gap-4 empty:hidden md:grid-cols-2">
        {shown.map((candidate) => {
          const result = results[`${mode}:${candidate.id}`];
          return (
            <li key={candidate.id} className={`p-5 sm:p-6 ${panelClass}`}>
              <p className="text-xl font-bold">{candidate.name}</p>
              {typeof result === "string" ? (
                <p className="text-sm text-warn">{result}</p>
              ) : (
                <ul className="mt-3 flex flex-col divide-y divide-line text-sm">
                  {result.routes.map((route) => (
                    <li key={route.user_id} className="flex justify-between gap-3 py-2.5">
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
                    <li key={person.user_id} className="flex justify-between gap-3 py-2.5 text-sub">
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
    </section>
  );
}
