"use client";

import { useState } from "react";
import { NaverMap } from "@/components/naver-map";
import { Badge, buttonClass, Card, Chip, ErrorText, inputClass, labelClass, SectionTitle } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatDay, formatMinutes } from "@/lib/format";
import { arrangeDay } from "@/lib/trips/travel";
import { CATEGORY, TRAVEL, type Itinerary, type Item, type Place, type Stay } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

// 일정 하나를 날짜별로 보고 고침. 고친 것은 저장을 눌러야 모두에게 보임
export function ItineraryEditor({
  tripId,
  plan,
  places,
  stays,
  selectedId,
  preferred,
  dates,
  canEdit,
}: {
  tripId: string;
  plan: Itinerary;
  places: Place[];
  stays: Stay[];
  selectedId: string | null;
  preferred: "car" | "transit";
  dates: string[];
  canEdit: boolean;
}) {
  const api = `/api/trips/${tripId}`;
  const { run, busy, error } = useAction();
  const [draft, setDraft] = useState<Item[] | null>(null); // 저장하지 않은 수정. 없으면 null
  const [day, setDay] = useState(1);
  const [openItem, setOpenItem] = useState("");
  const [adding, setAdding] = useState("");
  const [nextId, setNextId] = useState(1);

  const items = draft ?? plan.items;
  const today = items.filter((item) => item.day === day);
  const spotOf = (item: Item) =>
    places.find((place) => place.id === item.place_id) ?? stays.find((stay) => stay.id === item.accommodation_id);
  const unused = places.filter((place) => !items.some((item) => item.place_id === place.id));
  const outOfRange = items.some((item) => item.day > dates.length);

  const replaceDay = (next: Item[]) =>
    setDraft([...items.filter((item) => item.day !== day), ...arrangeDay(next, spotOf, preferred)].toSorted((a, b) => a.day - b.day));

  // 두 일정의 자리를 바꿈. 시작 시각도 서로 바꿔야 순서에 맞음
  function swap(index: number) {
    const next = [...today];
    const [first, second] = [today[index], today[index + 1]];
    next[index] = { ...second, start_time: first.start_time };
    next[index + 1] = { ...first, start_time: second.start_time };
    replaceDay(next);
  }

  const edit = (id: string, change: Partial<Item>) =>
    replaceDay(today.map((item) => (item.id === id ? { ...item, ...change } : item)));

  function add() {
    const place = places.find(({ id }) => id === adding);
    const stay = stays.find(({ id }) => id === adding);
    const title = place?.name ?? stay?.name ?? "자유 시간";
    replaceDay([
      ...today,
      {
        id: `new-${nextId}`,
        day,
        position: today.length + 1,
        kind: place ? "place" : stay ? "stay" : "etc",
        place_id: place?.id ?? null,
        accommodation_id: stay?.id ?? null,
        title,
        start_time: null,
        duration_minutes: stay ? 0 : 60,
        travel_mode: null,
        travel_minutes: null,
        memo: null,
        visit_status: "planned",
      },
    ]);
    setNextId(nextId + 1);
    setAdding("");
  }

  async function save() {
    const ok = await run(async () => {
      if (items.some((item) => !item.title.trim())) throw new Error("이름이 빈 일정이 있어요. 이름을 적어 주세요.");
      await callApi("PUT", `${api}/itineraries/${plan.id}/items`, {
        items: items
          .filter((item) => item.day <= dates.length)
          // 새로 넣은 일정의 임시 번호는 빼고 보냄 (JSON에서 undefined는 사라짐)
          .map((item) => ({ ...item, id: item.id.startsWith("new-") ? undefined : item.id })),
      });
      setDraft(null);
    });
    if (ok) setOpenItem("");
  }

  const points = today.flatMap((item) => {
    const spot = spotOf(item);
    return spot?.lat != null && spot.lng != null ? [{ lat: spot.lat, lng: spot.lng, title: item.title }] : [];
  });

  return (
    <section className="flex flex-col gap-5">
      <SectionTitle
        side={
          plan.id === selectedId ? (
            <Badge kind="ink">확정한 일정</Badge>
          ) : (
            canEdit && (
              <button
                type="button"
                disabled={busy || draft !== null}
                onClick={() => run(() => callApi("PATCH", api, { itinerary_id: plan.id }))}
                className={buttonClass("accent", "shrink-0")}
              >
                이 일정으로 확정
              </button>
            )
          )
        }
      >
        {plan.label}안 자세히 보기
      </SectionTitle>
      {outOfRange && (
        <p className="rounded-[16px] border border-warn/40 bg-panel backdrop-blur-xl text-warn px-4 py-3 text-sm font-medium">
          여행 날짜가 줄어서 마지막 날 뒤의 일정은 보이지 않아요. 일정을 다시 만들거나 저장하면 정리돼요.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {dates.map((date, index) => (
          <Chip key={date} on={day === index + 1} onClick={() => setDay(index + 1)}>
            {index + 1}일차 · {formatDay(date)}
          </Chip>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          {today.length === 0 && <p className="rounded-[20px] border border-line bg-panel backdrop-blur-xl px-5 py-8 text-center text-sub">이날은 일정이 없어요.</p>}
          <ol className="flex flex-col">
            {today.map((item, index) => {
              const place = places.find(({ id }) => id === item.place_id);
              const open = openItem === item.id;
              return (
                <li key={item.id}>
                  {item.travel_minutes !== null && item.travel_mode && (
                    <p className="my-2 ml-[72px] text-[13px] text-sub">
                      ↓ {TRAVEL[item.travel_mode]} 약 {formatMinutes(item.travel_minutes)}
                    </p>
                  )}
                  <div className={`rounded-[20px] border border-line bg-panel backdrop-blur-xl p-4 ${item.travel_minutes === null && index ? "mt-3" : ""}`}>
                    <div className="flex items-start gap-3">
                      <span className="w-11 shrink-0 pt-0.5 font-bold text-accent">
                        {item.start_time?.slice(0, 5) ?? "--:--"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold break-words">{item.title}</p>
                        <p className="text-[13px] text-sub">
                          {item.kind === "stay" ? "숙소" : place ? CATEGORY[place.category] : "기타"}
                          {item.duration_minutes ? ` · ${formatMinutes(item.duration_minutes)}` : ""}
                        </p>
                        {item.memo && <p className="mt-1 text-sm break-words">{item.memo}</p>}
                      </div>
                      {canEdit && (
                        <div className="flex shrink-0 gap-1">
                          <SmallButton label={`${item.title} 위로`} disabled={index === 0} onClick={() => swap(index - 1)}>
                            ↑
                          </SmallButton>
                          <SmallButton
                            label={`${item.title} 아래로`}
                            disabled={index === today.length - 1}
                            onClick={() => swap(index)}
                          >
                            ↓
                          </SmallButton>
                          <SmallButton label={`${item.title} 수정`} onClick={() => setOpenItem(open ? "" : item.id)}>
                            {open ? "닫기" : "수정"}
                          </SmallButton>
                        </div>
                      )}
                    </div>
                    {open && canEdit && (
                      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4">
                        {item.kind === "etc" && (
                          <label className={`${labelClass} col-span-2`}>
                            이름
                            <input
                              value={item.title}
                              maxLength={100}
                              onChange={(event) => edit(item.id, { title: event.target.value })}
                              className={inputClass}
                            />
                          </label>
                        )}
                        <label className={labelClass}>
                          시작 시각
                          <input
                            key={item.start_time}
                            type="time"
                            defaultValue={item.start_time?.slice(0, 5)}
                            onBlur={(event) =>
                              event.target.value &&
                              event.target.value !== item.start_time?.slice(0, 5) &&
                              edit(item.id, { start_time: event.target.value })
                            }
                            className={inputClass}
                          />
                        </label>
                        <label className={labelClass}>
                          머무는 시간 (분)
                          <input
                            type="number"
                            min={0}
                            max={1440}
                            step={10}
                            value={item.duration_minutes ?? ""}
                            onChange={(event) =>
                              edit(item.id, {
                                duration_minutes: event.target.value
                                  ? Math.min(1440, Math.max(0, Math.round(Number(event.target.value))))
                                  : null,
                              })
                            }
                            className={inputClass}
                          />
                        </label>
                        <label className={`${labelClass} col-span-2`}>
                          메모
                          <input
                            value={item.memo ?? ""}
                            maxLength={500}
                            onChange={(event) => edit(item.id, { memo: event.target.value || null })}
                            className={inputClass}
                          />
                        </label>
                        <p className="col-span-2 text-[13px] text-sub">
                          앞 일정이 끝나기 전 시각을 넣으면 가능한 시각으로 자동으로 밀려요.
                        </p>
                        <button
                          type="button"
                          onClick={() => replaceDay(today.filter(({ id }) => id !== item.id))}
                          className={buttonClass("outline", "col-span-2")}
                        >
                          이날 일정에서 빼기
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {canEdit && (
            <div className="flex gap-2">
              <select
                value={adding}
                onChange={(event) => setAdding(event.target.value)}
                aria-label="추가할 일정"
                className={inputClass}
              >
                <option value="">자유 시간 (이름을 바꿀 수 있어요)</option>
                {stays.map((stay) => (
                  <option key={stay.id} value={stay.id}>
                    숙소 · {stay.name}
                  </option>
                ))}
                {unused.map((place) => (
                  <option key={place.id} value={place.id}>
                    {CATEGORY[place.category]} · {place.name}
                  </option>
                ))}
              </select>
              <button type="button" onClick={add} className={buttonClass("outline", "shrink-0")}>
                일정 추가
              </button>
            </div>
          )}
          <ErrorText>{error}</ErrorText>
          {draft && (
            <div className="sticky bottom-24 z-20 flex flex-wrap items-center gap-2 rounded-[20px] border border-white bg-[#26343a] p-4 shadow-xl lg:bottom-5">
              <p className="mr-auto text-sm font-medium">저장하지 않은 수정이 있어요</p>
              <button type="button" disabled={busy} onClick={() => setDraft(null)} className={buttonClass("outline")}>
                되돌리기
              </button>
              <button type="button" disabled={busy} onClick={save} className={buttonClass("accent")}>
                {busy ? "저장하는 중..." : "일정 저장"}
              </button>
            </div>
          )}
        </div>
        <Card title={`${day}일차 지도`}>
          <NaverMap points={points} showPath className="h-72 w-full" />
          <p className="text-[13px] break-keep text-sub">
            이동시간은 직선거리로 어림한 값이에요. 위치를 모르는 곳은 지도에서 빠져요.
          </p>
        </Card>
      </div>
    </section>
  );
}

function SmallButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="min-h-9 min-w-9 cursor-pointer rounded-full border border-line px-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}
