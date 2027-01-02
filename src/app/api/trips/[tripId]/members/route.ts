import { requireTrip } from "@/lib/api/auth";
import { api, ok } from "@/lib/api/http";
import { listMembers } from "@/lib/trips/members";

// 구성원 목록: 이름, 권한, 출발지, 여행 조건
export const GET = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  return ok(await listMembers(supabase, tripId, userId));
});
