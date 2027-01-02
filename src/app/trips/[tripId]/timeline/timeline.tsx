"use client";

import Link from "next/link";
import { useState } from "react";
import { NaverMap } from "@/components/naver-map";
import { Badge, buttonClass, Card, Chip, Empty, ErrorText, Facts, PageTitle, Photo } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatDay, formatMinutes, mapLink } from "@/lib/format";
import { CATEGORY, TRAVEL, type Item, type Itinerary, type Place, type Stay } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

const VISIT: [Item["visit_status"], string][] = [
  ["planned", "예정"],
  ["visiting", "방문 중"],
  ["visited", "다녀옴"],
];

export function Timeline({
  tripId,
  plan,
  places,
  stays,
  dates,
  startDay,
  canEdit,
}: {
  tripId: string;
  plan: Itinerary;
  places: Place[];
  stays: Stay[];
  dates: string[];
  startDay: number;
  canEdit: boolean;
}) {
  const { run, busy, error } = useAction();
  const [day, setDay] = useState(startDay);
  const items = plan.items.filter((item) => item.day === day);
  const placeOf = (item: Item) => places.find(({ id }) => id === item.place_id);
  const spotOf = (item: Item) => placeOf(item) ?? stays.find(({ id }) => id === item.accommodation_id);
  const visited = items.filter((item) => item.visit_status === "visited").length;
  const visiting = items.find((item) => item.visit_status === "visiting");
  const next = items.find((item) => item.visit_status === "planned");
  const title = visiting ? `지금은 ${visiting.title}` : visited && next ? `다음은 ${next.title}` : `${day}일차 일정`;
  const points = items.flatMap((item) => {
    const spot = spotOf(item);
    return spot?.lat != null && spot.lng != null ? [{ lat: spot.lat, lng: spot.lng, title: item.title }] : [];
  });

  return (
    <>
      <PageTitle title={title} sub={`${plan.title} · ${items.length}개 일정 중 ${visited}개를 다녀왔어요`}>
        {(visiting ?? next) && (
          <a
            href={mapLink(spotOf((visiting ?? next)!)?.address ?? (visiting ?? next)!.title)}
            target="_blank"
            rel="noreferrer"
            className={buttonClass("accent")}
          >
            길찾기
          </a>
        )}
        {canEdit && (
          <Link href={`/trips/${tripId}/plan?step=5`} className={buttonClass("glass")}>
            일정 수정
          </Link>
        )}
      </PageTitle>
      <div className="flex flex-wrap gap-2">
        {dates.map((date, index) => (
          <Chip key={date} on={day === index + 1} onClick={() => setDay(index + 1)}>
            {index + 1}일차 · {formatDay(date)}
          </Chip>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">
          {items.length === 0 && <Empty>이날은 일정이 없어요.</Empty>}
          <ol className="flex flex-col gap-3">
            {items.map((item) => {
              const spot = spotOf(item);
              const place = placeOf(item);
              const booking = spot && { needed: "예약 필요", planned: "예약 예정", done: "예약 완료", not_needed: "" }[spot.reservation_status];
              return (
                <li key={item.id}>
                  {item.travel_minutes !== null && item.travel_mode && (
                    <p className="mb-3 text-[13px] text-sub">
                      ↓ {TRAVEL[item.travel_mode]} 약 {formatMinutes(item.travel_minutes)}
                    </p>
                  )}
                  <div
                    className={`flex flex-col gap-3 rounded-[20px] border bg-panel p-4 backdrop-blur-xl sm:p-5 ${
                      item.visit_status === "visiting" ? "border-2 border-white" : "border-line"
                    } ${item.visit_status === "visited" ? "opacity-70" : ""}`}
                  >
                    <div className="flex gap-3">
                      {spot && <Photo src={spot.image_url} name={item.title} className="size-16" />}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-accent">
                          {item.start_time?.slice(0, 5) ?? "시각 미정"}
                          {item.duration_minutes ? ` · ${formatMinutes(item.duration_minutes)}` : ""}
                        </p>
                        <p className="text-lg font-bold break-words">{item.title}</p>
                        <p className="text-[13px] text-sub">
                          {item.kind === "stay" ? "숙소" : place ? CATEGORY[place.category] : "기타"}
                        </p>
                      </div>
                      {booking && (
                        <div>
                          <Badge kind={booking === "예약 완료" ? "ink" : "warn"}>{booking}</Badge>
                        </div>
                      )}
                    </div>
                    {item.memo && <p className="text-sm break-words">{item.memo}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      {canEdit ? (
                        VISIT.map(([status, name]) => (
                          <Chip
                            key={status}
                            on={item.visit_status === status}
                            onClick={() => {
                              if (busy || item.visit_status === status) return;
                              run(() =>
                                callApi("PATCH", `/api/trips/${tripId}/itineraries/${plan.id}/items/${item.id}`, {
                                  visit_status: status,
                                }),
                              );
                            }}
                          >
                            {name}
                          </Chip>
                        ))
                      ) : (
                        <Badge kind="plain">{VISIT.find(([status]) => status === item.visit_status)![1]}</Badge>
                      )}
                    </div>
                    {spot && (
                      <details>
                        <summary className="cursor-pointer text-sm font-medium text-accent">자세히 보기</summary>
                        <div className="mt-3 flex flex-col gap-3">
                          <Facts
                            rows={[
                              ["주소", spot.address ?? "모름"],
                              ["전화", spot.phone ? <a href={`tel:${spot.phone.replace(/[^\d+]/g, "")}`} className="underline">{spot.phone}</a> : "모름"],
                              ...(place?.opening_hours ? [["영업시간", place.opening_hours] as [string, string]] : []),
                              ...(spot.reservation_note ? [["예약 메모", spot.reservation_note] as [string, string]] : []),
                            ]}
                          />
                          <div className="flex gap-2">
                            <a
                              href={mapLink(spot.address ?? spot.name)}
                              target="_blank"
                              rel="noreferrer"
                              className={buttonClass("outline", "flex-1")}
                            >
                              네이버 지도로 길찾기
                            </a>
                            {spot.link_url && (
                              <a href={spot.link_url} target="_blank" rel="noreferrer" className={buttonClass("outline", "flex-1")}>
                                링크 열기
                              </a>
                            )}
                          </div>
                        </div>
                      </details>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <Card title={`${day}일차 지도`}>
          <NaverMap points={points} showPath className="h-72 w-full" />
        </Card>
      </div>
    </>
  );
}
