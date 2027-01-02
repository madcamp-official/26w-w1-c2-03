import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";
import { lat, lng, nullable, oneOf, pick, readBody, str } from "@/lib/api/validate";
import { findRegion } from "@/lib/geo/regions";

type Params = { tripId: string };

// 여행지 후보와 투표 현황, 저장된 이동시간·교통비
export const GET = api<Params>(async (_request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  const [destinations, votes, routes] = await Promise.all([
    supabase.from("destinations").select("*").eq("trip_id", tripId).order("created_at"),
    supabase.from("destination_votes").select("user_id, destination_id").eq("trip_id", tripId),
    supabase
      .from("member_routes")
      .select("user_id, destination_id, mode, duration_minutes, cost")
      .eq("trip_id", tripId)
      .not("destination_id", "is", null),
  ]);
  const allVotes = unwrap(votes);
  const allRoutes = unwrap(routes);
  return ok(
    unwrap(destinations).map((destination) => {
      const mine = allVotes.filter((vote) => vote.destination_id === destination.id);
      return {
        ...destination,
        vote_count: mine.length,
        voted_by_me: mine.some((vote) => vote.user_id === userId),
        routes: allRoutes
          .filter((route) => route.destination_id === destination.id)
          .map(({ user_id, mode, duration_minutes, cost }) => ({ user_id, mode, duration_minutes, cost })),
      };
    }),
  );
});

// 여행지 후보 추가. 아는 시·군 이름이면 좌표를 자동으로 채움
export const POST = api<Params>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId, "edit");
  const input = pick(
    await readBody(request),
    {
      name: str(50),
      description: nullable(str(500)),
      lat: nullable(lat),
      lng: nullable(lng),
      source: oneOf("manual", "ai"),
    },
    ["name"],
  );
  const region = findRegion(input.name);
  const point =
    input.lat != null && input.lng != null
      ? { lat: input.lat, lng: input.lng }
      : { lat: region?.lat ?? null, lng: region?.lng ?? null };
  return ok(
    unwrap(
      await supabase
        .from("destinations")
        .insert({ ...input, ...point, trip_id: tripId, added_by: userId })
        .select("*")
        .single(),
    ),
    201,
  );
});
