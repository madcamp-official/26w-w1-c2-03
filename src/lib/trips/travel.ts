import { distanceKm } from "@/lib/geo/regions";

export type TravelMode = "car" | "transit" | "walk";
type Point = { lat: number; lng: number };

// 여행지 안에서 이동하는 시간의 어림값. 실제 길이 아니라 직선거리로 계산함
export function estimateTravel(from: Point, to: Point, preferred: "car" | "transit") {
  const km = distanceKm(from, to) * 1.3; // 길은 직선보다 돌아가므로
  const mode: TravelMode = km <= 1 ? "walk" : preferred;
  const speed = { walk: 4, transit: 18, car: 30 }[mode]; // 시속(km)
  const extra = { walk: 0, transit: 10, car: 5 }[mode]; // 기다리거나 주차하는 시간(분)
  return { travel_mode: mode, travel_minutes: Math.max(1, Math.round((km / speed) * 60 + extra)) };
}

export type Spot = { lat: number | null; lng: number | null };
type Visit = {
  start_time: string | null;
  duration_minutes: number | null;
  travel_mode: TravelMode | null;
  travel_minutes: number | null;
};

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) => {
  const safe = Math.min(minutes, 23 * 60 + 50);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
};

// 하루 일정의 이동시간을 다시 계산하고, 시간이 겹치면 뒤로 미룸 (적어 둔 시각보다 당기지는 않음)
export function arrangeDay<T extends Visit>(
  items: T[],
  spotOf: (item: T) => Spot | undefined,
  preferred: "car" | "transit",
): T[] {
  let free = 0; // 앞 일정이 끝나는 시각(분)
  let previous: Point | null = null;
  return items.map((item) => {
    const spot = spotOf(item);
    const point = spot?.lat != null && spot.lng != null ? { lat: spot.lat, lng: spot.lng } : null;
    const travel =
      previous && point
        ? estimateTravel(previous, point, preferred)
        : { travel_mode: null, travel_minutes: null };
    const ready = Math.ceil((free + (travel.travel_minutes ?? 0)) / 10) * 10;
    const start = Math.max(ready, item.start_time ? toMinutes(item.start_time) : free ? 0 : 600);
    free = start + (item.duration_minutes ?? 0);
    previous = point ?? previous;
    return { ...item, ...travel, start_time: toTime(start) };
  });
}
