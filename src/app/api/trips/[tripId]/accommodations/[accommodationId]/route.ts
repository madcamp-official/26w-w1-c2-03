import { requireTrip } from "@/lib/api/auth";
import { api } from "@/lib/api/http";
import { deleteRow, updateRow } from "@/lib/api/rows";
import { pickChanges, readBody } from "@/lib/api/validate";
import { accommodationFields } from "@/lib/trips/fields";

type Params = { tripId: string; accommodationId: string };

// 숙소 수정, 예약 상태 변경
export const PATCH = api<Params>(async (request, { tripId, accommodationId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  const changes = pickChanges(await readBody(request), accommodationFields);
  return updateRow(supabase, "accommodations", tripId, accommodationId, changes);
});

// 숙소 삭제
export const DELETE = api<Params>(async (_request, { tripId, accommodationId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  return deleteRow(supabase, "accommodations", tripId, accommodationId);
});
