import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";

// 장소와 숙소의 예약 상태를 한 목록으로. 숙소를 확정했으면 그 숙소만, 아니면 후보를 모두 보여줌
// needed, planned: 해야 할 예약 / done: 완료 / not_needed: 예약 불필요
export const GET = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase } = await requireTrip(tripId);
  const trip = unwrap(
    await supabase.from("trips").select("accommodation_id").eq("id", tripId).single(),
  );
  let stays = supabase
    .from("accommodations")
    .select("id, name, address, phone, link_url, check_in, check_out, reservation_status, reservation_note")
    .eq("trip_id", tripId);
  if (trip.accommodation_id) stays = stays.eq("id", trip.accommodation_id);
  const [places, accommodations] = await Promise.all([
    supabase
      .from("places")
      .select("id, category, name, address, phone, link_url, opening_hours, reservation_status, reservation_note")
      .eq("trip_id", tripId)
      .order("created_at"),
    stays.order("created_at"),
  ]);
  return ok([
    ...unwrap(accommodations).map((stay) => ({ type: "accommodation", ...stay })),
    ...unwrap(places).map((place) => ({ type: "place", ...place })),
  ]);
});
