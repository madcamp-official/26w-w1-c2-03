import { requireTrip } from "@/lib/api/auth";
import { api, badRequest, ok, unwrap } from "@/lib/api/http";
import { pickChanges, readBody, won } from "@/lib/api/validate";

const COLUMNS = "id, version, label, cost_transport, cost_stay, cost_food, cost_activity";

// 예상 예산: 확정한 일정, 없으면 가장 최근 A안의 네 비용을 더함 (모두 그룹 전체 금액)
export const GET = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase } = await requireTrip(tripId);
  const trip = unwrap(
    await supabase.from("trips").select("headcount, itinerary_id").eq("id", tripId).single(),
  );
  const itineraries = supabase.from("itineraries").select(COLUMNS).eq("trip_id", tripId);
  const plan = unwrap(
    await (trip.itinerary_id
      ? itineraries.eq("id", trip.itinerary_id)
      : itineraries.order("version", { ascending: false }).order("label").limit(1)
    ).maybeSingle(),
  );
  const total = plan && plan.cost_transport + plan.cost_stay + plan.cost_food + plan.cost_activity;
  return ok({
    total_group_estimate_krw: total,
    per_person_estimate_krw: total === null ? null : Math.ceil(total / trip.headcount),
    headcount: trip.headcount,
    version: plan?.version ?? null,
    label: plan?.label ?? null,
    itinerary_id: plan?.id ?? null,
    is_selected: trip.itinerary_id !== null,
    costs: plan && {
      transport: plan.cost_transport,
      stay: plan.cost_stay,
      food: plan.cost_food,
      activity: plan.cost_activity,
    },
  });
});

// 확정한 일정의 예상 비용 수정 (모두 그룹 전체 금액)
export const PATCH = api<{ tripId: string }>(async (request, { tripId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  const changes = pickChanges(await readBody(request), {
    cost_transport: won,
    cost_stay: won,
    cost_food: won,
    cost_activity: won,
  });
  const trip = unwrap(await supabase.from("trips").select("itinerary_id").eq("id", tripId).single());
  if (!trip.itinerary_id) throw badRequest("먼저 일정을 확정해 주세요", "ITINERARY_REQUIRED");
  return ok(
    unwrap(
      await supabase.from("itineraries").update(changes).eq("id", trip.itinerary_id).select(COLUMNS).single(),
    ),
  );
});
