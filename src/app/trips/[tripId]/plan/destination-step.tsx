import type { TripContext } from "@/components/trip-screen";
import { unwrap } from "@/lib/api/http";
import koreaMap from "@/lib/geo/korea-map.json";
import { POPULAR_NAMES, suggestRegions } from "@/lib/geo/popular";
import { provinceFinder } from "@/lib/geo/province";
import { distanceKm, findRegion, REGIONS } from "@/lib/geo/regions";
import type { Destination } from "@/lib/trips/types";
import { DestinationBoard } from "./destination-board";
import type { MapRegion } from "./destination-map";

// 계획 2단계: 여행지 후보를 모아 투표하고 하나로 확정
export async function DestinationStep({ supabase, trip, members, canEdit }: TripContext) {
  const [destinations, votes] = await Promise.all([
    supabase.from("destinations").select("id, name, description, lat, lng").eq("trip_id", trip.id).order("created_at"),
    supabase.from("destination_votes").select("user_id, destination_id").eq("trip_id", trip.id),
  ]);
  const allVotes = unwrap(votes);
  const departures = members.flatMap((member) => member.departure_place ?? []);
  const origins = departures.flatMap((place) => findRegion(place) ?? []);

  const candidates = (unwrap(destinations) as Destination[]).map(({ lat, lng, ...destination }) => {
    const distances =
      lat === null || lng === null ? [] : origins.map((origin) => distanceKm(origin, { lat, lng }));
    return {
      ...destination,
      voters: members
        .filter((member) =>
          allVotes.some((vote) => vote.user_id === member.user_id && vote.destination_id === destination.id),
        )
        .map(({ name, is_me }) => ({ name, is_me })),
      average_km: distances.length
        ? Math.round(distances.reduce((sum, km) => sum + km, 0) / distances.length)
        : null,
      max_km: distances.length ? Math.round(Math.max(...distances)) : null,
    };
  });

  // 지도의 모든 시·군을 고를 수 있음. 인기 여행지와 후보는 진하게 표시하고 위에 그림
  const major = new Set([...POPULAR_NAMES, "서울", "울릉", ...candidates.map(({ name }) => name)]);
  const provinceAt = provinceFinder(koreaMap.land);
  const regions = Object.entries(koreaMap.regions as Record<string, Omit<MapRegion, "name" | "major" | "province">>)
    .map(([name, shape]) => ({ name, major: major.has(name), province: provinceAt(shape.x, shape.y), ...shape }))
    .sort((a, b) => Number(a.major) - Number(b.major));

  return (
    <DestinationBoard
      tripId={trip.id}
      candidates={candidates}
      selectedId={trip.destination_id}
      hasLaterPlans={Boolean(trip.accommodation_id || trip.itinerary_id)}
      memberCount={members.length}
      missingDepartures={members.length - departures.length}
      ideas={suggestRegions(departures, candidates.map((candidate) => candidate.name))}
      regionNames={REGIONS.map((region) => region.name)}
      land={koreaMap.land}
      regions={regions}
      canEdit={canEdit}
    />
  );
}
