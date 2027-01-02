import { requireTrip } from "@/lib/api/auth";
import { api, notFound, ok, unwrap } from "@/lib/api/http";
import { isUuid } from "@/lib/api/validate";

type Params = { tripId: string; placeId: string };

// 가고 싶은 장소로 선택
export const PUT = api<Params>(async (_request, { tripId, placeId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  const place = isUuid(placeId)
    ? unwrap(
        await supabase.from("places").select("id").eq("trip_id", tripId).eq("id", placeId).maybeSingle(),
      )
    : null;
  if (!place) throw notFound("장소를 찾을 수 없어요");
  unwrap(
    await supabase
      .from("place_picks")
      .upsert(
        { trip_id: tripId, user_id: userId, place_id: placeId },
        { onConflict: "place_id,user_id", ignoreDuplicates: true },
      ),
  );
  return ok({ place_id: placeId, picked: true });
});

// 장소 선택 취소
export const DELETE = api<Params>(async (_request, { tripId, placeId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  if (!isUuid(placeId)) throw notFound("장소를 찾을 수 없어요");
  unwrap(
    await supabase
      .from("place_picks")
      .delete()
      .eq("trip_id", tripId)
      .eq("place_id", placeId)
      .eq("user_id", userId),
  );
  return ok({ place_id: placeId, picked: false });
});
