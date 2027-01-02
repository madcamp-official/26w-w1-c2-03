import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";

// 저장된 집합 장소까지의 경로 (여행지 후보까지의 시간은 GET /destinations에 있음)
export const GET = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase } = await requireTrip(tripId);
  return ok(
    unwrap(
      await supabase
        .from("member_routes")
        .select("user_id, mode, duration_minutes, cost, steps, updated_at")
        .eq("trip_id", tripId)
        .is("destination_id", null),
    ),
  );
});
