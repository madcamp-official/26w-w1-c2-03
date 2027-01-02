import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";

// 구성원 목록: 이름, 권한, 출발지, 여행 조건
export const GET = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  const rows = unwrap(
    await supabase
      .from("trip_members")
      .select(
        "user_id, role, departure_place, departure_lat, departure_lng, preferred_mode, preferences, budget, is_driver, car_seats, joined_at, profile:profiles(name, avatar_url)",
      )
      .eq("trip_id", tripId)
      .order("joined_at"),
  ) as unknown as ({ user_id: string; profile: { name: string; avatar_url: string | null } })[];
  return ok(
    rows.map(({ profile, ...member }) => ({
      ...member,
      name: profile?.name ?? "여행자",
      avatar_url: profile?.avatar_url ?? null,
      is_me: member.user_id === userId,
    })),
  );
});
