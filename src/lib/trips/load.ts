import type { Supabase } from "@/lib/api/auth";
import { unwrap } from "@/lib/api/http";
import { ITINERARY_COLUMNS, loadVersion, sortItems, type ItineraryRow } from "./itinerary";
import type { Itinerary, Place, Stay, Trip } from "./types";

// 화면(page.tsx)에서 여행 자료를 불러오는 코드

// 지금 여행지의 것만 보여줌. 여행지를 바꾸면 예전 여행지의 장소는 지우지 않고 숨겨 둠
const here = (trip: Trip) => (spot: { destination_id: string | null }) =>
  !spot.destination_id || spot.destination_id === trip.destination_id;

export async function loadPlaces(supabase: Supabase, trip: Trip) {
  const rows = unwrap(
    await supabase.from("places").select("*").eq("trip_id", trip.id).order("created_at"),
  ) as Place[];
  return rows.filter(here(trip));
}

export async function loadStays(supabase: Supabase, trip: Trip) {
  const rows = unwrap(
    await supabase.from("accommodations").select("*").eq("trip_id", trip.id).order("created_at"),
  ) as Stay[];
  return rows.filter(here(trip));
}

export async function loadSelectedItinerary(supabase: Supabase, trip: Trip) {
  if (!trip.itinerary_id) return null;
  const row = unwrap(
    await supabase.from("itineraries").select(ITINERARY_COLUMNS).eq("id", trip.itinerary_id).maybeSingle(),
  ) as unknown as ItineraryRow | null;
  return row && (sortItems(row) as unknown as Itinerary);
}

// 가장 최근에 만든 A/B/C. 예전에 만든 것을 골라 두었으면 그것도 함께 (맨 앞)
export async function loadItineraries(supabase: Supabase, trip: Trip) {
  const latest = unwrap(
    await supabase
      .from("itineraries")
      .select("version")
      .eq("trip_id", trip.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ) as { version: number } | null;
  if (!latest) return [];
  const plans = (await loadVersion(supabase, trip.id, latest.version)) as unknown as Itinerary[];
  const selected = plans.some((plan) => plan.id === trip.itinerary_id)
    ? null
    : await loadSelectedItinerary(supabase, trip);
  return selected ? [selected, ...plans] : plans;
}
