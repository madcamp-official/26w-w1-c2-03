import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";
import { pick, readBody } from "@/lib/api/validate";
import { getDestinationId } from "@/lib/trips/destination";
import { accommodationFields, newSpotFields, sourceOf } from "@/lib/trips/fields";
import { averageDistanceKm, getPickedPoints } from "@/lib/trips/picked";

type Params = { tripId: string };

// 숙소 후보와 투표 현황, 희망 장소까지의 평균 직선거리
export const GET = api<Params>(async (_request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  const [accommodations, votes, points] = await Promise.all([
    supabase.from("accommodations").select("*").eq("trip_id", tripId).order("created_at"),
    supabase.from("accommodation_votes").select("user_id, accommodation_id").eq("trip_id", tripId),
    getPickedPoints(supabase, tripId),
  ]);
  const allVotes = unwrap(votes);
  return ok(
    unwrap(accommodations).map((stay) => {
      const mine = allVotes.filter((vote) => vote.accommodation_id === stay.id);
      return {
        ...stay,
        vote_count: mine.length,
        voted_by_me: mine.some((vote) => vote.user_id === userId),
        distance_km: averageDistanceKm(stay, points),
      };
    }),
  );
});

// 숙소 후보 추가
export const POST = api<Params>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId, "edit");
  const input = pick(await readBody(request), { ...accommodationFields, ...newSpotFields }, ["name"]);
  const destination_id = input.destination_id ?? (await getDestinationId(supabase, tripId));
  const source = sourceOf(input.external_id);
  return ok(
    unwrap(
      await supabase
        .from("accommodations")
        .insert({ ...input, destination_id, source, trip_id: tripId, added_by: userId })
        .select("*")
        .single(),
    ),
    201,
  );
});
