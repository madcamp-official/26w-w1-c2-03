import type { SocialPopularityEvidence } from "@/lib/trips/place-badges";
import { remember } from "./request";

type InstagramMedia = {
  id?: string;
  caption?: string;
  permalink?: string;
  timestamp?: string;
  like_count?: number;
  comments_count?: number;
};

type GraphList<T> = { data?: T[]; error?: { message?: string; code?: number } };

const GRAPH_VERSION = process.env.INSTAGRAM_GRAPH_API_VERSION?.trim() || "v27.0";
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;
const MEDIA_FIELDS = "id,caption,permalink,timestamp,like_count,comments_count";
const MAX_MEDIA = 50;
const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

// 표기 차이가 실제 같은 장소임이 확인된 경우에만 캡션 검색 별칭으로 사용한다.
const CAPTION_ALIASES: Record<string, string[]> = {
  "설악산국립공원남설악": ["남설악", "설악산국립공원"],
  "설악산케이블카": ["설악케이블카", "설악산케이블카"],
  "신흥사설악산": ["설악산신흥사", "신흥사"],
  "속초관광수산시장": ["속초중앙시장", "속초관광수산시장"],
  "강릉중앙시장": ["강릉중앙시장"],
};

const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .toLocaleLowerCase("ko-KR")
    .replace(/#[\s]*/g, "")
    .replace(/[\s·&()（）［］【】,，./_\-]/g, "");

function configuration() {
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
  const instagramUserId = process.env.INSTAGRAM_USER_ID?.trim();
  if (!accessToken || !instagramUserId) return null;
  if (!/^v\d+\.\d+$/.test(GRAPH_VERSION)) return null;
  return { accessToken, instagramUserId };
}

async function graphGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const config = configuration();
  if (!config) throw new Error("Instagram API is not configured");

  const url = new URL(`${GRAPH_BASE}/${path.replace(/^\//, "")}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${config.accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  const body = await response.json().catch(() => null) as (T & { error?: { message?: string; code?: number } }) | null;

  if (!response.ok || !body || body.error) {
    const code = body?.error?.code ? ` (code ${body.error.code})` : "";
    throw new Error(`Instagram Graph API HTTP ${response.status}${code}`);
  }
  return body;
}

async function loadTopMedia(hashtag: string): Promise<InstagramMedia[]> {
  const config = configuration();
  if (!config) return [];

  return remember(`instagram:top-media:${hashtag}`, 360, async () => {
    const hashtagResult = await graphGet<GraphList<{ id: string; name?: string }>>(
      "ig_hashtag_search",
      {
        user_id: config.instagramUserId,
        q: hashtag,
      },
    );
    const hashtagId = hashtagResult.data?.[0]?.id;
    if (!hashtagId) return [];

    const media = await graphGet<GraphList<InstagramMedia>>(
      `${hashtagId}/top_media`,
      {
        user_id: config.instagramUserId,
        fields: MEDIA_FIELDS,
        limit: String(MAX_MEDIA),
      },
    );
    return Array.isArray(media.data) ? media.data.slice(0, MAX_MEDIA) : [];
  });
}

function matchTerms(name: string): string[] {
  const key = normalize(name);
  return [...new Set([key, ...(CAPTION_ALIASES[key] ?? []).map(normalize)])]
    .filter((term) => term.length >= 2);
}

function percentile(value: number, population: number[]): number {
  if (population.length <= 1) return 50;
  const lower = population.filter((candidate) => candidate < value).length;
  const equal = population.filter((candidate) => candidate === value).length;
  return ((lower + (equal - 1) / 2) / (population.length - 1)) * 100;
}

function buildEvidence(
  name: string,
  media: InstagramMedia[],
  measuredAt: string,
): SocialPopularityEvidence | null {
  const now = Date.now();
  const recent = media
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      const timestamp = Date.parse(item.timestamp ?? "");
      return Number.isFinite(timestamp) && timestamp <= now && now - timestamp <= WINDOW_MS;
    });

  if (recent.length === 0) return null;

  const terms = matchTerms(name);
  const matching = recent.filter(({ item }) => {
    const caption = normalize(item.caption ?? "");
    return terms.some((term) => caption.includes(term));
  });
  if (matching.length < 5) return null;

  const engagements = recent.map(({ item }) =>
    Math.max(0, Number(item.like_count) || 0) + Math.max(0, Number(item.comments_count) || 0) * 2,
  );

  const perPostScores = matching.map(({ item, index }) => {
    const resultCount = Math.max(1, media.length);
    const rankScore = resultCount <= 1 ? 50 : ((resultCount - Math.min(index, resultCount - 1)) / (resultCount - 1)) * 100;
    const engagement = Math.max(0, Number(item.like_count) || 0) +
      Math.max(0, Number(item.comments_count) || 0) * 2;
    const engagementScore = percentile(engagement, engagements);
    return 0.7 * rankScore + 0.3 * engagementScore;
  });
  const score = perPostScores.reduce((sum, value) => sum + value, 0) / perPostScores.length;
  if (score < 80) return null;

  const likes = matching.reduce((sum, { item }) => sum + Math.max(0, Number(item.like_count) || 0), 0);
  const comments = matching.reduce((sum, { item }) => sum + Math.max(0, Number(item.comments_count) || 0), 0);
  const avgLikes = Math.round(likes / matching.length);
  const avgComments = Math.round(comments / matching.length);
  const sourceUrl = matching
    .map(({ item }) => item.permalink)
    .find((url) => typeof url === "string" && /^https:\/\/(www\.)?instagram\.com\//.test(url));

  return {
    verified: true,
    score: Math.round(score),
    postCount: matching.length,
    windowDays: 30,
    measuredAt,
    avgLikes,
    avgComments,
    sourceUrl,
  };
}

/**
 * One regional hashtag is queried per destination/category request to conserve
 * Meta's unique-hashtag allowance. Only recent top-media posts whose captions
 * explicitly mention a place name are used as evidence.
 *
 * Missing credentials, unavailable permissions, an empty hashtag, or an API
 * failure return no evidence. They never break the tourism recommendation API.
 */
export async function getInstagramPopularityEvidence(
  destinationName: string,
  _category: "sight" | "food" | "activity",
  places: { external_id: string; name: string }[],
): Promise<Map<string, SocialPopularityEvidence>> {
  const result = new Map<string, SocialPopularityEvidence>();
  const config = configuration();
  if (!config) return result;

  const destinationTag = normalize(destinationName).replace(/(특별자치도|특별시|광역시|시|군)$/g, "");
  if (!destinationTag) return result;
  const hashtag = `${destinationTag}여행`;
  if (hashtag.length > 30) return result;

  try {
    const media = await loadTopMedia(hashtag);
    if (media.length === 0) return result;

    const measuredAt = new Date().toISOString();
    for (const place of places) {
      const evidence = buildEvidence(place.name, media, measuredAt);
      if (evidence) result.set(place.external_id, evidence);
    }
  } catch (error) {
    // API 키·권한·한도 문제는 로그에 토큰이나 요청 URL을 남기지 않고 추천 목록은 계속 제공한다.
    console.warn(
      "[Instagram popularity] evidence unavailable:",
      error instanceof Error ? error.message : "unknown error",
    );
  }

  return result;
}
