import { requireTrip } from "@/lib/api/auth";
import { api, ok } from "@/lib/api/http";
import { limitCalls } from "@/lib/api/limit";
import { int, pick, readBody } from "@/lib/api/validate";
import { searchNearby } from "@/lib/external/tour";
import { getConfirmedDestination, getSavedSpots } from "@/lib/trips/destination";
import { averageDistanceKm, getPickedPoints } from "@/lib/trips/picked";

// 숙소 추천 10곳 (한국관광공사). 희망 장소들의 가운데에서 가까운 순서
// 가격과 수용 인원은 관광공사가 주지 않아서, 담은 뒤 직접 입력해야 함
export const POST = api<{ tripId: string }>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId, "edit");
  limitCalls(`lookup:${userId}`, 30, 10);
  const { page } = pick(await readBody(request, true), { page: int(1, 50) });
  const [destination, points, saved] = await Promise.all([
    getConfirmedDestination(supabase, tripId),
    getPickedPoints(supabase, tripId),
    getSavedSpots(supabase, "accommodations", tripId),
  ]);
  const center = points.length
    ? {
        lat: points.reduce((sum, point) => sum + point.lat, 0) / points.length,
        lng: points.reduce((sum, point) => sum + point.lng, 0) / points.length,
      }
    : destination.location;
  const stays = await searchNearby("stay", center, { order: "distance", page });
  return ok({
    items: stays.map((stay) => ({
      ...stay,
      source: "tour_api",
      total_price: null,
      distance_km: averageDistanceKm(stay, points),
      saved_id: saved.get(stay.external_id) ?? null,
    })),
  });
});
