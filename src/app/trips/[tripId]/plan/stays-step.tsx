import type { TripContext } from "@/components/trip-screen";
import { unwrap } from "@/lib/api/http";
import { tripDays } from "@/lib/date";
import { loadPlaces, loadStays } from "@/lib/trips/load";
import { averageDistanceKm } from "@/lib/trips/picked";
import { NeedDestination } from "./need-destination";
import { StaysBoard } from "./stays-board";

// 계획 4단계: 숙소 후보를 비교하고 투표해서 확정
export async function StaysStep({ supabase, trip, members, canEdit, base }: TripContext) {
  if (!trip.destination_id) return <NeedDestination base={base} />;
  const [stays, votes, places, picks] = await Promise.all([
    loadStays(supabase, trip),
    supabase.from("accommodation_votes").select("user_id, accommodation_id").eq("trip_id", trip.id),
    loadPlaces(supabase, trip),
    supabase.from("place_picks").select("place_id").eq("trip_id", trip.id),
  ]);
  const allVotes = unwrap(votes);
  const picked = new Set(unwrap(picks).map((pick) => pick.place_id));
  const points = places.flatMap(({ id, name, lat, lng }) =>
    lat !== null && lng !== null && (picked.size === 0 || picked.has(id)) ? [{ title: name, lat, lng }] : [],
  );
  return (
    <StaysBoard
      key={trip.destination_id}
      tripId={trip.id}
      canEdit={canEdit}
      headcount={trip.headcount}
      memberCount={members.length}
      nights={tripDays(trip.start_date, trip.end_date) - 1}
      selectedId={trip.accommodation_id}
      hasItinerary={trip.itinerary_id !== null}
      places={points}
      stays={stays.map((stay) => ({
        ...stay,
        distance_km: averageDistanceKm(stay, points),
        voters: members
          .filter((member) =>
            allVotes.some((vote) => vote.accommodation_id === stay.id && vote.user_id === member.user_id),
          )
          .map(({ name, is_me }) => ({ name, is_me })),
      }))}
    />
  );
}
