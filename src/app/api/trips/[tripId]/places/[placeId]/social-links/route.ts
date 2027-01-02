import { requireTrip } from "@/lib/api/auth";
import { api, badRequest, notFound, ok, unwrap } from "@/lib/api/http";
import { isUuid, pick, readBody, url as httpUrl } from "@/lib/api/validate";

type Params = { tripId: string; placeId: string };

function instagramUrl(value: unknown, name: string) {
  const raw = httpUrl(value, name);
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw badRequest("인스타그램 게시물 주소를 확인해 주세요.");
  }

  const host = parsed.hostname.toLowerCase();
  const allowedHost = host === "instagram.com" || host === "www.instagram.com";
  const match = parsed.pathname.match(/^\/(p|reel|tv)\/([A-Za-z0-9_-]+)\/?$/i);
  if (parsed.protocol !== "https:" || !allowedHost || !match) {
    throw badRequest("공개 인스타그램 게시물 또는 릴스 주소를 입력해 주세요.");
  }

  // 추적용 query/hash는 제거해 같은 게시물이 중복 저장되지 않도록 정규화
  return `https://www.instagram.com/${match[1].toLowerCase()}/${match[2]}/`;
}

// 장소에 연결된 인스타그램 게시물 목록
export const GET = api<Params>(async (_request, { tripId, placeId }) => {
  const { supabase } = await requireTrip(tripId);
  if (!isUuid(placeId)) throw notFound("장소를 찾을 수 없어요");

  const place = unwrap(
    await supabase.from("places").select("id").eq("trip_id", tripId).eq("id", placeId).maybeSingle(),
  );
  if (!place) throw notFound("장소를 찾을 수 없어요");

  const links = unwrap(
    await supabase
      .from("place_social_links")
      .select("id, url, added_by, created_at, profile:profiles(name)")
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

  const place = unwrap(
    await supabase.from("places").select("id").eq("trip_id", tripId).eq("id", placeId).maybeSingle(),
  );
  if (!place) throw notFound("장소를 찾을 수 없어요");

  const { url } = pick(await readBody(request), { url: instagramUrl }, ["url"]);
  const link = unwrap(
    await supabase
      .from("place_social_links")
      .insert({ trip_id: tripId, place_id: placeId, url, added_by: userId })
      .select("id, url, added_by, created_at, profile:profiles(name)")
      .single(),
  );
  return ok(link, 201);
});
