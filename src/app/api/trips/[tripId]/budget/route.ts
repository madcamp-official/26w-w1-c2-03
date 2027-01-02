import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";

// 예상 예산: 확정한 일정의 비용(1인 기준)에 인원을 곱함
export const GET = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase } = await requireTrip(tripId);
  const trip = unwrap(
    await supabase
      .from("trips")
      .select("headcount, itinerary_id, accommodation_id")
      .eq("id", tripId)
      .single(),
  );
  const [itinerary, stay] = await Promise.all([
    trip.itinerary_id
      ? supabase
          .from("itineraries")
          .select("cost_transport, cost_stay, cost_food, cost_activity")
          .eq("id", trip.itinerary_id)
          .maybeSingle()
      : { data: null, error: null },
    trip.accommodation_id
      ? supabase.from("accommodations").select("total_price").eq("id", trip.accommodation_id).maybeSingle()
      : { data: null, error: null },
  ]);
  const costs = unwrap(itinerary);
  const stayTotal = unwrap(stay)?.total_price as number | null | undefined;

  const items = {
    transport: costs?.cost_transport ?? null,
    // 확정한 숙소의 실제 가격이 있으면 AI의 예상보다 먼저 씀
    stay: stayTotal != null ? Math.round(stayTotal / trip.headcount) : (costs?.cost_stay ?? null),
    food: costs?.cost_food ?? null,
    activity: costs?.cost_activity ?? null,
  };
  const known = Object.values(items).filter((cost): cost is number => cost !== null);
  const perPerson = known.length ? known.reduce((sum, cost) => sum + cost, 0) : null;
  return ok({
    headcount: trip.headcount,
    itinerary_id: trip.itinerary_id,
    items,
    per_person: perPerson,
    total: perPerson === null ? null : perPerson * trip.headcount,
  });
});
