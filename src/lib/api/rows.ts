import type { Supabase } from "./auth";
import { notFound, ok, unwrap } from "./http";
import { isUuid, type Json } from "./validate";

// 여행 안의 항목(여행지, 장소, 숙소) 하나를 지우거나 고치는 공통 코드
type Table = "destinations" | "places" | "accommodations";
const LABEL: Record<Table, string> = { destinations: "여행지", places: "장소", accommodations: "숙소" };
const missing = (table: Table) => notFound(`${LABEL[table]}를 찾을 수 없어요`);

export async function deleteRow(supabase: Supabase, table: Table, tripId: string, id: string) {
  if (!isUuid(id)) throw missing(table);
  const removed = unwrap(
    await supabase.from(table).delete().eq("trip_id", tripId).eq("id", id).select("id"),
  );
  if (removed.length === 0) throw missing(table);
  return ok({ id });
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
