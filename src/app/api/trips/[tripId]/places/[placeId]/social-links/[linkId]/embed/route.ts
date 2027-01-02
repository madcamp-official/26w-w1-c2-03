import { requireTrip } from "@/lib/api/auth";
import { ApiError, api, notFound, ok, unwrap } from "@/lib/api/http";
import { isUuid } from "@/lib/api/validate";

type Params = { tripId: string; placeId: string; linkId: string };

// 사용자가 미리보기를 요청했을 때만 Meta oEmbed로 공개 임베드 가능 여부 확인
export const GET = api<Params>(async (_request, { tripId, placeId, linkId }) => {
  const { supabase } = await requireTrip(tripId);
  if (!isUuid(placeId) || !isUuid(linkId)) throw notFound("게시물을 찾을 수 없어요");

  const link = unwrap(
    await supabase
      .from("place_social_links")
      .select("url")
      .eq("trip_id", tripId)
      .eq("place_id", placeId)
      .eq("id", linkId)
      .maybeSingle(),
  );
  if (!link) throw notFound("게시물을 찾을 수 없어요");

  const endpoint = new URL("https://graph.facebook.com/v27.0/instagram_oembed");
  endpoint.searchParams.set("url", link.url);
  endpoint.searchParams.set("maxwidth", "320");
  endpoint.searchParams.set("omitscript", "true");

  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ApiError(502, "INSTAGRAM_UNAVAILABLE", "인스타그램 미리보기를 불러오지 못했어요. 링크로 직접 확인해 주세요.");
  }

  if (!response.ok) {
    throw new ApiError(422, "INSTAGRAM_NOT_EMBEDDABLE", "공개 게시물이 아니거나 미리보기를 허용하지 않는 게시물이에요. 링크로 직접 확인해 주세요.");
  }

  const data = (await response.json().catch(() => null)) as
    | { provider_name?: string; html?: string }
    | null;
  if (data?.provider_name !== "Instagram" || typeof data.html !== "string" || !data.html.includes("instagram-media")) {
    throw new ApiError(422, "INSTAGRAM_NOT_EMBEDDABLE", "이 게시물은 미리보기를 지원하지 않아요. 링크로 직접 확인해 주세요.");
  }

  // Meta HTML을 브라우저에 그대로 전달하지 않고, 검증 결과와 저장된 정식 URL만 반환
  return ok({ url: link.url, available: true });
});
