import type { Supabase } from "@/lib/api/auth";
import { unwrap } from "@/lib/api/http";
import { distanceKm } from "@/lib/geo/regions";

export const ITINERARY_COLUMNS =
  "id, version, label, title, summary, cost_transport, cost_stay, cost_food, cost_activity, created_at, " +
  "items:itinerary_items(id, day, position, kind, place_id, accommodation_id, title, start_time, duration_minutes, travel_mode, travel_minutes, memo, visit_status)";

type Item = { day: number; position: number };
export type ItineraryRow = { id: string; version: number; label: string; items: Item[] };

// 방문 순서대로 정리해서 돌려줌
export const sortItems = <T extends ItineraryRow>(row: T): T => ({
  ...row,
  items: row.items.toSorted((a, b) => a.day - b.day || a.position - b.position),
});

export async function loadVersion(supabase: Supabase, tripId: string, version: number) {
  const rows = unwrap(
    await supabase
      .from("itineraries")
      .select(ITINERARY_COLUMNS)
      .eq("trip_id", tripId)
      .eq("version", version)
      .order("label"),
  ) as unknown as ItineraryRow[];
  return rows.map(sortItems);
}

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
