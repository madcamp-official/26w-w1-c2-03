import type { Supabase } from "@/lib/api/auth";
import { unwrap } from "@/lib/api/http";
import { distanceKm } from "@/lib/geo/regions";

type Point = { lat: number; lng: number };
type MaybePoint = { lat: number | null; lng: number | null };

// 구성원이 고른 장소들의 좌표. 아무도 고르지 않았으면 등록된 장소 전부
export async function getPickedPoints(supabase: Supabase, tripId: string): Promise<Point[]> {
  const [places, picks] = await Promise.all([
    supabase.from("places").select("id, lat, lng").eq("trip_id", tripId),
    supabase.from("place_picks").select("place_id").eq("trip_id", tripId),
  ]);
  const picked = new Set(unwrap(picks).map((row) => row.place_id));
  return unwrap(places).filter(
    (place) => place.lat !== null && place.lng !== null && (picked.size === 0 || picked.has(place.id)),
  );
}

export function averageDistanceKm(from: MaybePoint, points: Point[]) {
  if (from.lat === null || from.lng === null || points.length === 0) return null;
  const origin = { lat: from.lat, lng: from.lng };
  const total = points.reduce((sum, point) => sum + distanceKm(origin, point), 0);
  return Math.round((total / points.length) * 10) / 10;
}
