import { requireTrip } from "@/lib/api/auth";
import { api, notFound, ok, unwrap } from "@/lib/api/http";
import { isUuid, pickChanges, readBody } from "@/lib/api/validate";
import { itemFields } from "@/lib/trips/fields";

// 일정 항목 하나 수정 (방문 상태, 제목, 시각 등)
// 순서를 바꾸거나 항목을 추가, 삭제할 때는 PUT .../items로 전체를 보냄
export const PATCH = api<{ tripId: string; itineraryId: string; itemId: string }>(
  async (request, { tripId, itineraryId, itemId }) => {
    const { supabase } = await requireTrip(tripId, "edit");
    const changes = pickChanges(await readBody(request), itemFields);
    const item =
      isUuid(itineraryId) && isUuid(itemId)
        ? unwrap(
            await supabase
              .from("itinerary_items")
              .update(changes)
              .eq("trip_id", tripId)
              .eq("itinerary_id", itineraryId)
              .eq("id", itemId)
              .select(
                "id, day, position, kind, place_id, accommodation_id, title, start_time, duration_minutes, travel_mode, travel_minutes, memo, visit_status",
              )
              .maybeSingle(),
          )
        : null;
    if (!item) throw notFound("일정 항목을 찾을 수 없어요");
    return ok(item);
  },
);
