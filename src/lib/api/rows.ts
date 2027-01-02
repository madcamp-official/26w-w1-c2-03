import type { Supabase } from "./auth";
import { conflict, noContent, notFound, ok, unwrap } from "./http";
import { isUuid, type Json } from "./validate";

// 여행 안의 항목(여행지, 장소, 숙소) 하나를 지우거나 고치는 공통 코드
type Table = "destinations" | "places" | "accommodations";
const LABEL: Record<Table, string> = { destinations: "여행지", places: "장소", accommodations: "숙소" };
const missing = (table: Table) => notFound(`${LABEL[table]}를 찾을 수 없어요`);

// 이 항목을 가리키는 곳: [표, 칸]. trips는 여행 id가 id 칸에 있음
const USED_BY: Record<Table, [string, string][]> = {
  destinations: [["trips", "destination_id"], ["places", "destination_id"], ["accommodations", "destination_id"]],
  places: [["itinerary_items", "place_id"]],
  accommodations: [["trips", "accommodation_id"], ["itinerary_items", "accommodation_id"]],
};

// 확정했거나 일정에서 쓰고 있는 항목은 지우지 않음 (409)
export async function deleteRow(supabase: Supabase, table: Table, tripId: string, id: string) {
  if (!isUuid(id)) throw missing(table);
  const uses = await Promise.all(
    USED_BY[table].map(([from, column]) =>
      supabase
        .from(from)
        .select("id")
        .eq(from === "trips" ? "id" : "trip_id", tripId)
        .eq(column, id)
        .limit(1),
    ),
  );
  if (uses.some((use) => unwrap(use).length > 0)) {
    throw conflict(`확정했거나 다른 곳에서 쓰고 있는 ${LABEL[table]}는 지울 수 없어요`);
  }
  const removed = unwrap(
    await supabase.from(table).delete().eq("trip_id", tripId).eq("id", id).select("id"),
  );
  if (removed.length === 0) throw missing(table);
  return noContent();
}

export async function updateRow(
  supabase: Supabase,
  table: Table,
  tripId: string,
  id: string,
  changes: Json,
) {
  if (!isUuid(id)) throw missing(table);
  const row = unwrap(
    await supabase.from(table).update(changes).eq("trip_id", tripId).eq("id", id).select("*").maybeSingle(),
  );
  if (!row) throw missing(table);
  return ok(row);
}
