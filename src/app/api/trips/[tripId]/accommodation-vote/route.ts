import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";
import { pick, readBody, uuid } from "@/lib/api/validate";

type Params = { tripId: string };

// 숙소 투표. 한 사람이 한 표라서, 다시 투표하면 표가 옮겨짐
export const PUT = api<Params>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  const { accommodation_id } = pick(await readBody(request), { accommodation_id: uuid }, ["accommodation_id"]);
  unwrap(
    await supabase
      .from("accommodation_votes")
      .upsert({ trip_id: tripId, user_id: userId, accommodation_id }, { onConflict: "trip_id,user_id" }),
  );
  return ok({ accommodation_id });
});

// 숙소 투표 취소
export const DELETE = api<Params>(async (_request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  unwrap(
    await supabase.from("accommodation_votes").delete().eq("trip_id", tripId).eq("user_id", userId),
  );
  return ok({ accommodation_id: null });
});
