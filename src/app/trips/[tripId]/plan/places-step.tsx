import type { TripContext } from "@/components/trip-screen";
import { unwrap } from "@/lib/api/http";
import { loadPlaces } from "@/lib/trips/load";
import { NeedDestination } from "./need-destination";
import { PlacesBoard } from "./places-board";

// 계획 3단계: 각자 가고 싶은 장소 고르기
export async function PlacesStep({ supabase, trip, members, canEdit, base }: TripContext) {
  if (!trip.destination_id) return <NeedDestination base={base} />;
  const [places, picks] = await Promise.all([
    loadPlaces(supabase, trip),
    supabase.from("place_picks").select("place_id, user_id").eq("trip_id", trip.id),
  ]);
  const allPicks = unwrap(picks);
  return (
    <PlacesBoard
      key={trip.destination_id}
      tripId={trip.id}
      canEdit={canEdit}
      places={places.map((place) => ({
        ...place,
        pickers: members
          .filter((member) => allPicks.some((pick) => pick.place_id === place.id && pick.user_id === member.user_id))
          .map(({ name, is_me }) => ({ name, is_me })),
      }))}
    />
  );
}
