"use client";

import { useState, type FormEvent } from "react";
import { Badge, buttonClass, Card, Chip, Empty, ErrorText, inputClass, labelClass, Photo, SectionTitle } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatWon, mapLink } from "@/lib/format";
import { CATEGORY, type Category, type Place } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";
import { spotBody, useSpots, type Spot } from "@/lib/use-spots";

type PickedPlace = Place & { pickers: { name: string; is_me: boolean }[] };

const CATEGORIES = Object.entries(CATEGORY) as [Category, string][];
const isMine = (place: PickedPlace) => place.pickers.some((picker) => picker.is_me);

export function PlacesBoard({
  tripId,
  places,
  canEdit,
}: {
  tripId: string;
  places: PickedPlace[];
  canEdit: boolean;
}) {
  const api = `/api/trips/${tripId}`;
  const { run, busy, error } = useAction();
  const [category, setCategory] = useState<Category>("sight");
  const [onlyMine, setOnlyMine] = useState(false);
  const spots = useSpots(`${api}/places/recommend`, category, canEdit);
  const saved = places
    .filter((place) => place.category === category && (!onlyMine || isMine(place)))
    .toSorted((a, b) => b.pickers.length - a.pickers.length);
  const fresh = spots.items.filter((spot) => !places.some((place) => place.external_id === spot.external_id));

  const toggle = (place: PickedPlace) =>
    run(() => callApi(isMine(place) ? "DELETE" : "PUT", `${api}/places/${place.id}/pick`));

  // 추천을 고르면 여행에 담고 내 희망 장소로도 표시함
  const addSpot = (spot: Spot) =>
    run(async () => {
      const { id } = await callApi<{ id: string }>("POST", `${api}/places`, { category, ...spotBody(spot) });
      await callApi("PUT", `${api}/places/${id}/pick`);
    });

  function remove(place: PickedPlace) {
    if (!window.confirm(`${place.name}을(를) 목록에서 지울까요? 고른 사람들의 선택도 함께 지워져요.`)) return;
    run(() => callApi("DELETE", `${api}/places/${place.id}`));
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold sm:text-[28px]">가고 싶은 곳을 골라주세요</h1>
        <p className="mt-2 text-sub">여러 명이 고른 곳일수록 일정에 먼저 들어가요.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(([key, name]) => (
          <Chip key={key} on={key === category} onClick={() => setCategory(key)}>
            {name} {places.filter((place) => place.category === key).length || ""}
          </Chip>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="grid gap-8 xl:grid-cols-[1fr_360px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <section className="flex flex-col gap-4">
            <SectionTitle
              side={
                <Chip on={onlyMine} onClick={() => setOnlyMine(!onlyMine)}>
                  내가 고른 곳만
                </Chip>
              }
            >
              우리가 담은 {CATEGORY[category]}
            </SectionTitle>
            {saved.length === 0 && (
              <Empty>
                {onlyMine ? "아직 고른 곳이 없어요." : canEdit ? "아래 추천에서 고르거나 직접 추가해 보세요." : "아직 담은 곳이 없어요."}
              </Empty>
            )}
            <ul className="grid gap-4 sm:grid-cols-2">
              {saved.map((place) => (
                <li key={place.id} className="flex flex-col gap-3 rounded-xl border border-line p-4">
                  <SpotInfo spot={place} officialSource={Boolean(place.external_id)} />
                  {place.description && <p className="text-sm break-words text-sub">{place.description}</p>}
                  {place.cost_per_person !== null && (
                    <p className="text-sm font-medium">1인 {formatWon(place.cost_per_person)}</p>
                  )}
                  <p className="mt-auto text-sm">
                    <b>{place.pickers.length}명이 골랐어요</b>
                    <span className="text-sub">
                      {place.pickers.length > 0 &&
                        ` · ${place.pickers.map((picker) => (picker.is_me ? "나" : picker.name)).join(", ")}`}
                    </span>
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    aria-pressed={isMine(place)}
                    onClick={() => toggle(place)}
                    className={buttonClass(isMine(place) ? "ink" : "outline")}
                  >
                    {isMine(place) ? "선택 취소" : "나도 가고 싶어요"}
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => remove(place)}
                      className="cursor-pointer self-start text-sm text-sub underline"
                    >
                      목록에서 지우기
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {canEdit && (
            <section className="flex flex-col gap-4">
              <SectionTitle side={<span className="text-[13px] text-sub">한국관광공사</span>}>
                근처 추천 {CATEGORY[category]}
              </SectionTitle>
              <ul className="grid gap-4 sm:grid-cols-2">
                {fresh.map((spot) => (
                  <li key={spot.external_id} className="flex flex-col justify-between gap-3 rounded-xl border border-line p-4">
                    <SpotInfo spot={spot} officialSource />
                    <button type="button" disabled={busy} onClick={() => addSpot(spot)} className={buttonClass("outline")}>
                      담고 선택하기
                    </button>
                  </li>
                ))}
              </ul>
              <MoreSpots spots={spots} empty={fresh.length === 0} />
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {canEdit && <AddPlace tripId={tripId} category={category} />}
          <Card title="내가 고른 곳" tone="soft" side={<Badge>{places.filter(isMine).length}곳</Badge>}>
            {places.some(isMine) ? (
              <ul className="flex flex-col gap-2">
                {places.filter(isMine).map((place) => (
                  <li key={place.id} className="flex justify-between gap-3 text-[15px]">
                    <span className="min-w-0 break-words">{place.name}</span>
                    <span className="shrink-0 text-sm text-sub">{CATEGORY[place.category]}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-sub">아직 없어요.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}

export function SpotInfo({\n  spot,\n  officialSource = false,\n}: {\n  spot: Pick<Spot, "name" | "address" | "phone" | "image_url">;\n  officialSource?: boolean;\n}) {
  return (
    <div className="flex gap-3">
      <Photo src={spot.image_url} name={spot.name} className="size-20" />
      <div className="min-w-0">
        <h3 className="font-bold break-words">{spot.name}</h3>\n        {officialSource && (\n          <a\n            href={`https://korean.visitkorea.or.kr/search/search_list.do?keyword=${encodeURIComponent(spot.name)}`}\n            target="_blank"\n            rel="noreferrer"\n            className="mt-1 inline-flex items-center rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-sub hover:bg-soft"\n            title="한국관광공사 공식 관광정보 검색 결과 보기"\n          >\n            한국관광공사 공식 관광정보 ↗\n          </a>\n        )}
        {spot.address && <p className="mt-0.5 text-[13px] break-words text-sub">{spot.address}</p>}
        <a
          href={mapLink(spot.name)}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-[13px] font-medium text-accent underline"
        >
          네이버 지도에서 보기
        </a>
      </div>
    </div>
  );
}

// 추천 목록 아래: 불러오는 중, 오류, 더 보기
export function MoreSpots({ spots, empty }: { spots: ReturnType<typeof useSpots>; empty: boolean }) {
  if (spots.loading) return <p className="py-4 text-center text-sub">추천을 불러오는 중...</p>;
  return (
    <div className="flex flex-col gap-3">
      <ErrorText>{spots.error}</ErrorText>
      {empty && !spots.error && <p className="text-center text-sub">더 보여줄 추천이 없어요.</p>}
      {(!spots.ended || spots.error) && (
        <button type="button" onClick={spots.more} className={buttonClass("outline")}>
          {spots.error ? "다시 시도" : "추천 더 보기"}
        </button>
      )}
    </div>
  );
}

function AddPlace({ tripId, category }: { tripId: string; category: Category }) {
  const { run, busy, error } = useAction();

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name)).trim();
    const ok = await run(async () => {
      if (!text("name")) throw new Error("장소 이름을 적어 주세요.");
      const { id } = await callApi<{ id: string }>("POST", `/api/trips/${tripId}/places`, {
        category,
        name: text("name"),
        address: text("address") || null,
        link_url: text("link_url") || null,
        cost_per_person: text("cost") ? Number(text("cost")) : null,
      });
      await callApi("PUT", `/api/trips/${tripId}/places/${id}/pick`);
    });
    if (ok) form.reset();
  }

  return (
    <Card title={`${CATEGORY[category]} 직접 추가`}>
      <form onSubmit={add} className="flex flex-col gap-3">
        <label className={labelClass}>
          이름
          <input name="name" maxLength={100} placeholder="예: 안목해변" className={inputClass} />
        </label>
        <label className={labelClass}>
          주소 (선택)
          <input name="address" maxLength={200} className={inputClass} />
        </label>
        <label className={labelClass}>
          1인 비용 (선택, 원)
          <input name="cost" type="number" min={0} max={10000000} inputMode="numeric" className={inputClass} />
        </label>
        <label className={labelClass}>
          링크 (선택)
          <input name="link_url" type="url" placeholder="https://" className={inputClass} />
        </label>
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy} className={buttonClass("ink")}>
          {busy ? "추가하는 중..." : "추가하고 선택하기"}
        </button>
        <p className="text-[13px] break-keep text-sub">직접 추가한 곳은 지도 위치를 몰라서 이동시간 계산에서 빠져요.</p>
      </form>
    </Card>
  );
}
