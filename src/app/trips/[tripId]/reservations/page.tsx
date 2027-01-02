import type { Metadata } from "next";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { loadPlaces, loadStays } from "@/lib/trips/load";
import { CATEGORY } from "@/lib/trips/types";
import { ReservationBoard } from "./reservation-board";

export const metadata: Metadata = { title: "예약 | 모여" };

export default function ReservationsPage(props: PageProps<"/trips/[tripId]/reservations">) {
  return (
    <TripScreen page={props} tab="/reservations">
      {(context) => <Reservations {...context} />}
    </TripScreen>
  );
}

async function Reservations({ supabase, trip, canEdit }: TripContext) {
  const [places, stays] = await Promise.all([loadPlaces(supabase, trip), loadStays(supabase, trip)]);
  return (
    <ReservationBoard
      canEdit={canEdit}
      rows={[
        // 숙소를 확정했으면 그 숙소만, 아니면 후보 모두
        ...stays
          .filter((stay) => !trip.accommodation_id || stay.id === trip.accommodation_id)
          .map((stay) => ({
            ...stay,
            path: `/api/trips/${trip.id}/accommodations/${stay.id}`,
            type: trip.accommodation_id ? "숙소" : "숙소 후보",
          })),
        ...places.map((place) => ({
          ...place,
          path: `/api/trips/${trip.id}/places/${place.id}`,
          type: CATEGORY[place.category],
        })),
      ].map(({ id, path, type, name, phone, link_url, reservation_status, reservation_note }) => ({
        id, path, type, name, phone, link_url, reservation_status, reservation_note,
      }))}
    />
  );
}
