import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";

// 저장된 집합 장소까지의 경로
// 지금은 약관 확인 전이라 경로를 저장하지 않아서 항상 빈 목록. 화면은 POST /routes/calculate의 답을 씀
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
