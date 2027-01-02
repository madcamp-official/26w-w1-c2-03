import { requireTrip } from "@/lib/api/auth";
import { api, noContent, notFound, unwrap } from "@/lib/api/http";
import { isUuid } from "@/lib/api/validate";

type Params = { tripId: string; placeId: string; linkId: string };

export const DELETE = api<Params>(async (_request, { tripId, placeId, linkId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  if (!isUuid(placeId) || !isUuid(linkId)) throw notFound("공유 링크를 찾을 수 없어요");

  const removed = unwrap(
    await supabase
      .from("place_social_links")
      .delete()
      .eq("trip_id", tripId)
      .eq("place_id", placeId)
      .eq("id", linkId)
      .select("id")
      .maybeSingle(),
  );
  if (!removed) throw notFound("공유 링크를 찾을 수 없어요");
  return noContent();
});
