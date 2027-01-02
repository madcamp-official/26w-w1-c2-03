import type { Supabase } from "@/lib/api/auth";
import { unwrap } from "@/lib/api/http";

type Row = { user_id: string; profile: { name: string; avatar_url: string | null } | null };

// 구성원 목록: 이름, 권한, 출발지, 여행 조건
export async function listMembers(supabase: Supabase, tripId: string, myId: string) {
  const rows = unwrap(
    await supabase
      .from("trip_members")
      .select(
        "user_id, role, departure_place, departure_lat, departure_lng, preferred_mode, preferences, budget, is_driver, car_seats, joined_at, profile:profiles(name, avatar_url)",
      )
      .eq("trip_id", tripId)
      .order("joined_at"),
  ) as unknown as Row[];
  return rows.map(({ profile, ...member }) => ({
    ...member,
    name: profile?.name ?? "여행자",
    avatar_url: profile?.avatar_url ?? null,
    is_me: member.user_id === myId,
  }));
}
