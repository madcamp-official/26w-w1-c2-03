import type { TripContext } from "@/components/trip-screen";
import { addDays, tripDays } from "@/lib/date";
import { loadItineraries, loadPlaces, loadStays } from "@/lib/trips/load";
import { ItineraryBoard } from "./itinerary-board";
import { NeedDestination } from "./need-destination";

// 계획 5단계: A/B/C 일정을 만들고 비교해서 고치고 확정
export async function ItineraryStep({ supabase, trip, canEdit, base }: TripContext) {
  if (!trip.destination_id) return <NeedDestination base={base} />;
  const [plans, places, stays] = await Promise.all([
    loadItineraries(supabase, trip),
    loadPlaces(supabase, trip),
    loadStays(supabase, trip),
  ]);
  return (
    <ItineraryBoard
      tripId={trip.id}
      canEdit={canEdit}
      plans={plans}
      places={places}
      stays={stays.filter((stay) => stay.id === trip.accommodation_id)}
      selectedId={trip.itinerary_id}
      headcount={trip.headcount}
      preferred={trip.transport_mode === "car" ? "car" : "transit"}
      dates={Array.from({ length: tripDays(trip.start_date, trip.end_date) }, (_, index) =>
        addDays(trip.start_date, index),
      )}
    />
  );
}
