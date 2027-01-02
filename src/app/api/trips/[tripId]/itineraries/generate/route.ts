import { requireTrip } from "@/lib/api/auth";
import { api, ok } from "@/lib/api/http";
import { limitCalls } from "@/lib/api/limit";
import { generateItineraries } from "@/lib/trips/generate";
import { loadVersion } from "@/lib/trips/itinerary";

export const maxDuration = 120; // AI가 답하는 데 오래 걸릴 수 있음(초)

// AI 일정 A/B/C 생성. 다시 부르면 version이 오르고 이전 일정은 남음
export const POST = api<{ tripId: string }>(async (_request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId, "edit");
  limitCalls(`ai:${userId}`, 5, 10); // 하루 무료 횟수를 나눠 쓰도록 10분에 5번까지
  const version = await generateItineraries(supabase, tripId);
  return ok({ version, itineraries: await loadVersion(supabase, tripId, version) }, 201);
});
