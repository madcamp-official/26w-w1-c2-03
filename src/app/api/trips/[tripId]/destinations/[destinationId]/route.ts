import { requireTrip } from "@/lib/api/auth";
import { api } from "@/lib/api/http";
import { deleteRow } from "@/lib/api/rows";

// 여행지 후보 삭제
export const DELETE = api<{ tripId: string; destinationId: string }>(
  async (_request, { tripId, destinationId }) => {
    const { supabase } = await requireTrip(tripId, "edit");
    return deleteRow(supabase, "destinations", tripId, destinationId);
  },
);
