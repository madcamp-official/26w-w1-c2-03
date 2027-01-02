import { requireTrip } from "@/lib/api/auth";
import { api, ok } from "@/lib/api/http";
import { limitCalls } from "@/lib/api/limit";
import { int, oneOf, pick, readBody } from "@/lib/api/validate";
import { searchNearby } from "@/lib/external/tour";
import { getInstagramPopularityEvidence } from "@/lib/external/instagram-popularity";
import { getConfirmedDestination, getSavedSpots } from "@/lib/trips/destination";

// 장소 추천 10곳 (한국관광공사). 저장하지 않고, 고르면 그대로 POST /places로 추가함
// page를 2, 3으로 올리면 다음 10곳이 나옴
export const POST = api<{ tripId: string }>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId, "edit");
  limitCalls(`lookup:${userId}`, 30, 10);
  const { category, page } = pick(
    await readBody(request),
    { category: oneOf("sight", "food", "activity"), page: int(1, 50) },
    ["category"],
  );
  const destination = await getConfirmedDestination(supabase, tripId);
  const [spots, saved] = await Promise.all([
    searchNearby(category, destination.location, { order: "updated", page }),
    getSavedSpots(supabase, "places", tripId),
  ]);
  const socialPopularity = await getInstagramPopularityEvidence(destination.name, category, spots);

  return ok({
    items: spots.map((spot) => ({
      ...spot,
      category,
      source: "tour_api",
      socialPopularity: socialPopularity.get(spot.external_id) ?? null,
      saved_id: saved.get(spot.external_id) ?? null, // 이미 담은 장소면 그 id
    })),
  });
});
