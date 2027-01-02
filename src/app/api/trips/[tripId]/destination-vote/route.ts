import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";
import { pick, readBody, uuid } from "@/lib/api/validate";

type Params = { tripId: string };

// 여행지 투표. 한 사람이 한 표라서, 다시 투표하면 표가 옮겨짐
export const PUT = api<Params>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  const { destination_id } = pick(await readBody(request), { destination_id: uuid }, ["destination_id"]);
  unwrap(
    await supabase
      .from("destination_votes")
      .upsert({ trip_id: tripId, user_id: userId, destination_id }, { onConflict: "trip_id,user_id" }),
  );
  return ok({ destination_id });
});

// 여행지 투표 취소
export const DELETE = api<Params>(async (_request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  unwrap(
    await supabase.from("destination_votes").delete().eq("trip_id", tripId).eq("user_id", userId),
  );
  return ok({ destination_id: null });
});
