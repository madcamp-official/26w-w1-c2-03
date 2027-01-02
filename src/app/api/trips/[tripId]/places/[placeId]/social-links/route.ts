import { requireTrip } from "@/lib/api/auth";
import { api, ok, pick, readBody, unwrap, notFound } from "@/lib/api/http";
import { isUuid } from "@/lib/api/validate";
import { url as httpUrl } from "@/lib/api/validate";

type Params = { tripId: string; placeId: string };

function instagramUrl(value: unknown, name: string) {
  const valueUrl = httpUrl(value, name);
  const parsed = new URL(valueUrl);
  const host = parsed.hostname.toLowerCase();
  const allowedHost = host === "instagram.com" || host === "www.instagram.com";
  const allowedPost = /^\/(p|reel|tv)\/[^/]+/i.test(parsed.pathname);
  if (parsed.protocol !== "https:" || !allowedHost || !allowedPost) {
    throw new Error("인스타그램 게시물 또는 릴스 주소를 입력해 주세요.");
  }
  return parsed.toString();
}

// 장소에 연결된 인스타그램 게시물 목록
export const GET = api<Params>(async (_request, { tripId, placeId }) => {
  const { supabase } = await requireTrip(tripId);
  if (!isUuid(placeId)) throw notFound("장소를 찾을 수 없어요");
  const links = unwrap(
    await supabase
      .from("place_social_links")
      .select("id, trip_id, place_id, url, added_by, created_at")
      .eq("trip_id", tripId)
      .eq("place_id", placeId)
      .order("created_at", { ascending: false }),
  );
  return ok(links);
});

// 공개 인스타그램 게시물 또는 릴스 링크 공유
export const POST = api<Params>(async (request, { tripId, placeId }) => {
  const { supabase, userId } = await requireTrip(tripId, "edit");
  if (!isUuid(placeId)) throw notFound("장소를 찾을 수 없어요");
  const { url } = pick(await readBody(request), { url: instagramUrl }, ["url"]);
  const link = unwrap(
    await supabase
      .from("place_social_links")
      .insert({ trip_id: tripId, place_id: placeId, url, added_by: userId })
      .select("id, trip_id, place_id, url, added_by, created_at")
      .single(),
  );
  return ok(link, 201);
});
