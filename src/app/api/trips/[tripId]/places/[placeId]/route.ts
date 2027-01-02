import { requireTrip } from "@/lib/api/auth";
import { api } from "@/lib/api/http";
import { deleteRow, updateRow } from "@/lib/api/rows";
import { pickChanges, readBody } from "@/lib/api/validate";
import { placeFields } from "@/lib/trips/fields";

type Params = { tripId: string; placeId: string };

// 장소 수정, 예약 상태 변경
export const PATCH = api<Params>(async (request, { tripId, placeId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  const changes = pickChanges(await readBody(request), placeFields);
  return updateRow(supabase, "places", tripId, placeId, changes);
});

// 장소 삭제
export const DELETE = api<Params>(async (_request, { tripId, placeId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  return deleteRow(supabase, "places", tripId, placeId);
});
