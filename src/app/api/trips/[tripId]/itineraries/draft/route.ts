import { requireTrip } from "@/lib/api/auth";
import { api, ok } from "@/lib/api/http";
import { limitCalls } from "@/lib/api/limit";
import { draftItineraries } from "@/lib/trips/draft";
import { loadVersion } from "@/lib/trips/itinerary";

// AI 없이 A/B/C 일정 만들기 (무료). 답의 모양은 generate와 같음
export const POST = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId, "edit");
  limitCalls(`draft:${userId}`, 20, 10); // 만들 때마다 DB에 쌓이므로 10분에 20번까지
  const version = await draftItineraries(supabase, tripId);
  return ok({ version, itineraries: await loadVersion(supabase, tripId, version) }, 201);
});
