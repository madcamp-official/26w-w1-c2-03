import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";
import { oneOf, pick, readBody } from "@/lib/api/validate";
import { getConfirmedDestination, getDestinationId } from "@/lib/trips/destination";
import { getInstagramPopularityEvidence } from "@/lib/external/instagram-popularity";
import { placeFields, newSpotFields, sourceOf } from "@/lib/trips/fields";

type Params = { tripId: string };

// 희망 장소 목록. ?category=sight, food, activity (없으면 전체)
export const GET = api<Params>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  const category = new URL(request.url).searchParams.get("category");
  let query = supabase.from("places").select("*").eq("trip_id", tripId);
  if (category) {
    query = query.eq("category", oneOf("sight", "food", "activity")(category, "category"));
  }
  const [places, picks] = await Promise.all([
    query.order("created_at"),
    supabase.from("place_picks").select("place_id, user_id").eq("trip_id", tripId),
  ]);
  const allPicks = unwrap(picks);
  return ok(
    unwrap(places).map((place) => {
      const pickedBy = allPicks.filter((row) => row.place_id === place.id).map((row) => row.user_id);
      return { ...place, pick_count: pickedBy.length, picked_by: pickedBy, picked_by_me: pickedBy.includes(userId) };
    }),
  );
});

// 장소 추가 (직접 입력, 또는 추천 목록에서 고른 것을 그대로 보냄)
export const POST = api<Params>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId, "edit");
  const input = pick(await readBody(request), { ...placeFields, ...newSpotFields }, ["category", "name"]);
  const destination = input.external_id
    ? await getConfirmedDestination(supabase, tripId)
    : null;
  const destination_id =
    input.destination_id ?? destination?.id ?? (await getDestinationId(supabase, tripId));
  const source = sourceOf(input.external_id);
  const socialPopularity =
    input.external_id && destination
      ? (await getInstagramPopularityEvidence(destination.name, input.category, [
          { external_id: input.external_id, name: input.name },
        ])).get(input.external_id) ?? null
      : null;

  return ok(
    unwrap(
      await supabase
        .from("places")
        .insert({
          ...input,
          destination_id,
          source,
          ...(socialPopularity ? { social_popularity: socialPopularity } : {}),
          trip_id: tripId,
          added_by: userId,
        })
        .select("*")
        .single(),
    ),
    201,
  );
});
