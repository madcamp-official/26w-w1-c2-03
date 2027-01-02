import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";
import { ITINERARY_COLUMNS, loadVersion, sortItems, type ItineraryRow } from "@/lib/trips/itinerary";

// 가장 최근 A/B/C와 확정한 일정
export const GET = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase } = await requireTrip(tripId);
  const [trip, latest] = await Promise.all([
    supabase.from("trips").select("itinerary_id").eq("id", tripId).single(),
    supabase
      .from("itineraries")
      .select("version")
      .eq("trip_id", tripId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const selectedId = unwrap(trip).itinerary_id as string | null;
  const version = (unwrap(latest)?.version as number | undefined) ?? null;
  const itineraries = version === null ? [] : await loadVersion(supabase, tripId, version);

  // 예전 version의 일정을 확정해 두었을 수도 있음
  let selected = itineraries.find((row) => row.id === selectedId) ?? null;
  if (selectedId && !selected) {
    const row = unwrap(
      await supabase.from("itineraries").select(ITINERARY_COLUMNS).eq("id", selectedId).maybeSingle(),
    ) as unknown as ItineraryRow | null;
    selected = row && sortItems(row);
  }
  return ok({ version, itineraries, selected_itinerary_id: selectedId, selected });
});
