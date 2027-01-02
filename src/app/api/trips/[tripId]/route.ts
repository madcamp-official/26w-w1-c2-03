import { requireTrip } from "@/lib/api/auth";
import { api, badRequest, noContent, ok, unwrap } from "@/lib/api/http";
import {
  date, datetime, int, lat, lng, nullable, oneOf, pickChanges, readBody, str, uuid,
} from "@/lib/api/validate";
import { listMembers } from "@/lib/trips/members";

type Params = { tripId: string };

// 여행 개요: 여행 정보, 확정된 여행지와 숙소, 6단계 상태
export const GET = api<Params>(async (_request, { tripId }) => {
  const { supabase, userId, role } = await requireTrip(tripId);
  const trip = unwrap(await supabase.from("trips").select("*").eq("id", tripId).single());
  const [steps, members, destination, accommodation] = await Promise.all([
    supabase.from("trip_steps").select("step, status").eq("trip_id", tripId).order("step"),
    listMembers(supabase, tripId, userId),
    trip.destination_id
      ? supabase.from("destinations").select("*").eq("id", trip.destination_id).maybeSingle()
      : { data: null, error: null },
    trip.accommodation_id
      ? supabase.from("accommodations").select("*").eq("id", trip.accommodation_id).maybeSingle()
      : { data: null, error: null },
  ]);
  return ok({
    ...trip,
    my_role: role,
    member_count: members.length,
    members,
    destination: unwrap(destination),
    accommodation: unwrap(accommodation),
    steps: unwrap(steps),
  });
});

// 여행 수정, 여행지·숙소·일정 확정 (destination_id 등에 null을 보내면 확정 취소)
export const PATCH = api<Params>(async (request, { tripId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  const changes = pickChanges(await readBody(request), {
    title: str(50),
    start_date: date,
    end_date: date,
    headcount: int(1, 30),
    destination_id: nullable(uuid),
    accommodation_id: nullable(uuid),
    itinerary_id: nullable(uuid),
    transport_mode: nullable(oneOf("car", "transit", "mixed")),
    meeting_place: nullable(str(100)),
    meeting_lat: nullable(lat),
    meeting_lng: nullable(lng),
    meeting_at: nullable(datetime),
  });

  if (changes.headcount !== undefined) {
    const members = unwrap(
      await supabase.from("trip_members").select("user_id").eq("trip_id", tripId),
    );
    if (members.length > changes.headcount) {
      throw badRequest(`이미 ${members.length}명이 참여하고 있어요`, "HEADCOUNT_TOO_SMALL");
    }
  }
  // 집합 장소 이름만 바꾸면 예전 좌표가 남지 않도록 비움
  if (changes.meeting_place !== undefined) {
    changes.meeting_lat ??= null;
    changes.meeting_lng ??= null;
  }
  const trip = unwrap(
    await supabase.from("trips").update(changes).eq("id", tripId).select("*").single(),
  );
  return ok(trip);
});

// 여행 삭제 (여행장만)
export const DELETE = api<Params>(async (_request, { tripId }) => {
  const { supabase } = await requireTrip(tripId, "own");
  unwrap(await supabase.from("trips").delete().eq("id", tripId));
  return noContent();
});
