import type { Supabase } from "@/lib/api/auth";
import { unwrap } from "@/lib/api/http";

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
