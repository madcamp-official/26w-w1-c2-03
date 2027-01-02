"use client";

import { useState, type FormEvent } from "react";
import { NaverMap, type MapPoint } from "@/components/naver-map";
import { Badge, buttonClass, Card, Chip, Empty, ErrorText, inputClass, labelClass, SectionTitle } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatWon } from "@/lib/format";
import type { Stay } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";
import { spotBody, useSpots } from "@/lib/use-spots";
import { MoreSpots, SpotInfo } from "./places-board";

type Candidate = Stay & { distance_km: number | null; voters: { name: string; is_me: boolean }[] };

const SORTS: [string, (a: Candidate, b: Candidate) => number][] = [
  ["투표 많은 순", (a, b) => b.voters.length - a.voters.length],
  ["가격 낮은 순", (a, b) => (a.total_price ?? Infinity) - (b.total_price ?? Infinity) || 0],
  ["거리 가까운 순", (a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity) || 0],
];

export function StaysBoard({
  tripId,
  stays,
  places,
  selectedId,
  hasItinerary,
  headcount,
  memberCount,
  nights,
  canEdit,
}: {
  tripId: string;
  stays: Candidate[];
  places: MapPoint[];
  selectedId: string | null;
  hasItinerary: boolean;
  headcount: number;
  memberCount: number;
  nights: number;
  canEdit: boolean;
}) {
  const api = `/api/trips/${tripId}`;
  const { run, busy, error } = useAction();
  const [sort, setSort] = useState(0);
  const [editing, setEditing] = useState("");
  const spots = useSpots(`${api}/accommodations/recommend`, undefined, canEdit);
  const fresh = spots.items.filter((spot) => !stays.some((stay) => stay.external_id === spot.external_id));
  const sorted = stays.toSorted(SORTS[sort][1]);
  const selected = stays.find((stay) => stay.id === selectedId);
  const onMap = sorted.flatMap(({ name, lat, lng }) => (lat !== null && lng !== null ? [{ title: name, lat, lng }] : []));

  function confirmStay(id: string | null) {
    if (hasItinerary && !window.confirm("숙소를 바꾸면 일정을 다시 확인해야 해요. 바꿀까요?")) return;
    run(() => callApi("PATCH", api, { accommodation_id: id }));
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">어디에서 묵을까요?</h1>
        <p className="mt-2 text-sub">
          {nights === 0
            ? "당일 여행이라 숙소 없이 다음으로 넘어가도 돼요."
            : `${headcount}명이 ${nights}박 할 숙소를 비교하고 투표해요. 숙소 없이 다음으로 가도 돼요.`}
        </p>
      </div>
      {selected && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-accent-soft px-5 py-4">
          <p className="text-lg font-bold">확정한 숙소: {selected.name}</p>
          {canEdit && (
            <button type="button" disabled={busy} onClick={() => confirmStay(null)} className={buttonClass("outline")}>
              확정 취소
            </button>
          )}
        </div>
      )}
      <ErrorText>{error}</ErrorText>

      <div className="grid gap-8 xl:grid-cols-[1fr_400px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <section className="flex flex-col gap-4">
            <SectionTitle>숙소 후보 {stays.length}곳</SectionTitle>
            {stays.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {SORTS.map(([name], index) => (
                  <Chip key={name} on={sort === index} onClick={() => setSort(index)}>
                    {name}
                  </Chip>
                ))}
              </div>
            )}
            {stays.length === 0 && (
              <Empty>{canEdit ? "아래 추천에서 고르거나 찾아 둔 숙소를 직접 추가해 보세요." : "아직 숙소 후보가 없어요."}</Empty>
            )}
            <ul className="flex flex-col gap-4">
              {sorted.map((stay) => {
                const mine = stay.voters.some((voter) => voter.is_me);
                const chosen = stay.id === selectedId;
                return (
                  <li
                    key={stay.id}
                    className={`flex flex-col gap-4 rounded-xl border p-5 ${chosen ? "border-accent" : "border-line"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <SpotInfo spot={stay} />
                      {chosen && <Badge kind="ink">확정</Badge>}
                    </div>
                    <dl className="grid grid-cols-2 gap-3 rounded-lg bg-soft p-4 text-sm sm:grid-cols-4">
                      <Fact name="전체 가격" value={stay.total_price === null ? "입력 전" : formatWon(stay.total_price)} />
                      <Fact
                        name="1인 가격"
                        value={
                          stay.total_price === null ? "입력 전" : formatWon(Math.ceil(stay.total_price / headcount))
                        }
                      />
                      <Fact
                        name="최대 인원"
                        value={stay.capacity === null ? "입력 전" : `${stay.capacity}명`}
                        warn={stay.capacity !== null && stay.capacity < headcount}
                      />
                      <Fact
                        name="희망 장소까지"
                        value={stay.distance_km === null ? "알 수 없음" : `평균 ${stay.distance_km}km`}
                      />
                    </dl>
                    {stay.capacity !== null && stay.capacity < headcount && (
                      <p className="text-sm font-medium text-warn">{headcount}명이 묵기에는 자리가 모자라요.</p>
                    )}
                    <p className="text-sm">
                      <b>
                        {memberCount}명 중 {stay.voters.length}표
                      </b>
                      <span className="text-sub">
                        {stay.voters.length > 0 &&
                          ` · ${stay.voters.map((voter) => (voter.is_me ? "나" : voter.name)).join(", ")}`}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        aria-pressed={mine}
                        onClick={() =>
                          run(() =>
                            mine
                              ? callApi("DELETE", `${api}/accommodation-vote`)
                              : callApi("PUT", `${api}/accommodation-vote`, { accommodation_id: stay.id }),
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
                          onClick={() => confirmStay(stay.id)}
                          className={buttonClass("accent", "flex-1")}
                        >
                          이곳으로 확정
                        </button>
                      )}
                      {stay.link_url && (
                        <a href={stay.link_url} target="_blank" rel="noreferrer" className={buttonClass("outline", "flex-1")}>
                          숙소 페이지
                        </a>
                      )}
                    </div>
                    {canEdit && (
                      <div className="flex gap-4 text-sm text-sub">
                        <button
                          type="button"
                          onClick={() => setEditing(editing === stay.id ? "" : stay.id)}
                          aria-expanded={editing === stay.id}
                          className="cursor-pointer underline"
                        >
                          {editing === stay.id ? "닫기" : "가격과 정보 수정"}
                        </button>
                        {!chosen && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              if (!window.confirm(`${stay.name} 후보를 지울까요?`)) return;
                              run(() => callApi("DELETE", `${api}/accommodations/${stay.id}`));
                            }}
                            className="cursor-pointer underline"
                          >
                            후보에서 빼기
                          </button>
                        )}
                      </div>
                    )}
                    {editing === stay.id && (
                      <StayForm tripId={tripId} stay={stay} onSaved={() => setEditing("")} />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {canEdit && (
            <section className="flex flex-col gap-4">
              <SectionTitle side={<span className="text-[13px] text-sub">한국관광공사</span>}>근처 숙소 추천</SectionTitle>
              <p className="-mt-2 text-sm break-keep text-sub">
                희망 장소에서 가까운 순서예요. 가격은 알 수 없어서, 담은 뒤 직접 적어야 비교할 수 있어요.
              </p>
              <ul className="grid gap-4 sm:grid-cols-2">
                {fresh.map((spot) => (
                  <li key={spot.external_id} className="flex flex-col justify-between gap-3 rounded-xl border border-line p-4">
                    <SpotInfo spot={spot} />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] text-sub">
                        {spot.distance_km != null && `희망 장소까지 평균 ${spot.distance_km}km`}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => callApi("POST", `${api}/accommodations`, spotBody(spot)))}
                        className={buttonClass("outline", "shrink-0")}
                      >
                        후보에 담기
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <MoreSpots spots={spots} empty={fresh.length === 0} />
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <Card title="숙소 위치">
            <NaverMap points={onMap} className="h-64 w-full" />
            <p className="text-[13px] text-sub">번호는 지금 보이는 숙소 순서예요. 위치를 모르는 숙소는 빠져요.</p>
          </Card>
          {places.length > 0 && (
            <Card title="우리의 희망 장소" tone="soft">
              <p className="text-sm break-words text-sub">{places.map((place) => place.title).join(", ")}</p>
            </Card>
          )}
          {canEdit && (
            <Card title="숙소 직접 추가">
              <StayForm tripId={tripId} />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function Fact({ name, value, warn = false }: { name: string; value: string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-[13px] text-sub">{name}</dt>
      <dd className={`mt-0.5 font-bold ${warn ? "text-warn" : ""}`}>{value}</dd>
    </div>
  );
}

// stay가 있으면 고치기, 없으면 새로 추가
export function StayForm({ tripId, stay, onSaved }: { tripId: string; stay?: Stay; onSaved?: () => void }) {
  const { run, busy, error } = useAction();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name)).trim();
    const number = (name: string) => (text(name) ? Number(text(name)) : null);
    const ok = await run(async () => {
      if (!text("name")) throw new Error("숙소 이름을 적어 주세요.");
      const body = {
        name: text("name"),
        address: text("address") || null,
        total_price: number("total_price"),
        capacity: number("capacity"),
        check_in: text("check_in") || null,
        check_out: text("check_out") || null,
        link_url: text("link_url") || null,
      };
      const path = `/api/trips/${tripId}/accommodations`;
      await (stay ? callApi("PATCH", `${path}/${stay.id}`, body) : callApi("POST", path, body));
    });
    if (!ok) return;
    if (!stay) form.reset();
    onSaved?.();
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3">
      <label className={`${labelClass} col-span-2`}>
        숙소 이름
        <input name="name" defaultValue={stay?.name} maxLength={100} className={inputClass} />
      </label>
      <label className={`${labelClass} col-span-2`}>
        주소 (선택)
        <input name="address" defaultValue={stay?.address ?? ""} maxLength={200} className={inputClass} />
      </label>
      <label className={labelClass}>
        전체 가격 (원)
        <input
          name="total_price"
          type="number"
          min={0}
          max={100000000}
          inputMode="numeric"
          defaultValue={stay?.total_price ?? ""}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        최대 인원
        <input name="capacity" type="number" min={1} max={100} defaultValue={stay?.capacity ?? ""} className={inputClass} />
      </label>
      <label className={labelClass}>
        체크인
        <input name="check_in" type="time" defaultValue={stay?.check_in?.slice(0, 5)} className={inputClass} />
      </label>
      <label className={labelClass}>
        체크아웃
        <input name="check_out" type="time" defaultValue={stay?.check_out?.slice(0, 5)} className={inputClass} />
      </label>
      <label className={`${labelClass} col-span-2`}>
        예약 페이지 링크 (선택)
        <input name="link_url" type="url" placeholder="https://" defaultValue={stay?.link_url ?? ""} className={inputClass} />
      </label>
      <div className="col-span-2">
        <ErrorText>{error}</ErrorText>
      </div>
      <button type="submit" disabled={busy} className={buttonClass("ink", "col-span-2")}>
        {busy ? "저장하는 중..." : stay ? "저장" : "후보에 추가"}
      </button>
    </form>
  );
}
