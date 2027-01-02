import { requireTrip } from "@/lib/api/auth";
import { api, notFound, ok, unwrap } from "@/lib/api/http";
import { isUuid, oneOf, pick, readBody } from "@/lib/api/validate";

// 방문 상태 변경: planned(예정), visiting(진행 중), visited(완료)
export const PATCH = api<{ tripId: string; itemId: string }>(async (request, { tripId, itemId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  const { visit_status } = pick(
    await readBody(request),
    { visit_status: oneOf("planned", "visiting", "visited") },
    ["visit_status"],
  );
  const item = isUuid(itemId)
    ? unwrap(
        await supabase
          .from("itinerary_items")
          .update({ visit_status })
          .eq("trip_id", tripId)
          .eq("id", itemId)
          .select("id, visit_status")
          .maybeSingle(),
      )
    : null;
  if (!item) throw notFound("일정 항목을 찾을 수 없어요");
  return ok(item);
});
