import { requireTrip } from "@/lib/api/auth";
import { api, badRequest, notFound, ok, unwrap } from "@/lib/api/http";
import {
  int, isUuid, nullable, oneOf, pick, readBody, str, time, uuid, type Json,
} from "@/lib/api/validate";
import { tripDays } from "@/lib/date";
import { ITINERARY_COLUMNS, sortItems, type ItineraryRow } from "@/lib/trips/itinerary";

// 일정 편집. items 배열 전체를 보내면 순서 변경, 추가, 삭제가 한 번에 저장됨
// 같은 날 안에서는 배열에 적힌 순서가 곧 방문 순서
export const PUT = api<{ tripId: string; itineraryId: string }>(
  async (request, { tripId, itineraryId }) => {
    const { supabase } = await requireTrip(tripId, "edit");
    const { items } = await readBody(request);
    if (!Array.isArray(items) || items.length > 300) {
      throw badRequest("items는 300개 이하의 목록이어야 해요");
    }
    const trip = unwrap(
      await supabase.from("trips").select("start_date, end_date").eq("id", tripId).single(),
    );
    const itinerary = isUuid(itineraryId)
      ? unwrap(
          await supabase
            .from("itineraries")
            .select("id")
            .eq("trip_id", tripId)
            .eq("id", itineraryId)
            .maybeSingle(),
        )
      : null;
    if (!itinerary) throw notFound("일정을 찾을 수 없어요", "ITINERARY_NOT_FOUND");

    const days = tripDays(trip.start_date, trip.end_date);
    const positions = new Map<number, number>();
    const rows = items.map((raw) => {
      if (!raw || typeof raw !== "object") throw badRequest("items 안의 값을 확인해 주세요");
      const item = pick(
        raw as Json,
        {
          id: uuid,
          day: int(1, days),
          kind: oneOf("place", "stay", "etc"),
          place_id: nullable(uuid),
          accommodation_id: nullable(uuid),
          title: str(100),
          start_time: nullable(time),
          duration_minutes: nullable(int(0, 1440)),
          travel_mode: nullable(oneOf("car", "transit", "walk")),
          travel_minutes: nullable(int(0, 1440)),
          memo: nullable(str(500)),
          visit_status: oneOf("planned", "visiting", "visited"),
        },
        ["day", "title"],
      );
      if (item.place_id && item.accommodation_id) {
        throw badRequest("한 항목에는 장소나 숙소 중 하나만 넣을 수 있어요");
      }
      const kind = item.accommodation_id ? "stay" : item.place_id ? "place" : (item.kind ?? "etc");
      const position = (positions.get(item.day) ?? 0) + 1;
      positions.set(item.day, position);
      return { ...item, kind, position };
    });

    unwrap(
      await supabase.rpc("replace_itinerary_items", { p_itinerary_id: itineraryId, p_items: rows }),
    );
    const saved = unwrap(
      await supabase.from("itineraries").select(ITINERARY_COLUMNS).eq("id", itineraryId).single(),
    ) as unknown as ItineraryRow;
    return ok(sortItems(saved));
  },
);
