import { landmarkOf } from "@/lib/geo/landmarks";
import { REGIONS } from "@/lib/geo/regions";
import { findRegionPhoto } from "@/lib/external/tour";

const DAY = 86_400;

// 지역의 대표 사진(한국관광공사)으로 보냄. 로그인 없이 첫 화면에서도 씀
// 정해 둔 지역 이름만 받고 결과를 오래 기억하게 해서, 관광공사 호출 한도를 거의 쓰지 않음
export async function GET(_request: Request, { params }: { params: Promise<{ region: string }> }) {
  const name = decodeURIComponent((await params).region);
  const region = REGIONS.find((candidate) => candidate.name === name);
  if (!region) return new Response(null, { status: 404 });

  const image = await findRegionPhoto(region, landmarkOf(name)?.keyword).catch(() => undefined);
  if (image) {
    return new Response(null, {
      status: 302,
      headers: { Location: new URL(image).href, "Cache-Control": `public, max-age=${DAY}, s-maxage=${DAY * 7}, stale-while-revalidate=${DAY * 30}` },
    });
  }
  // 사진이 없으면 하루 뒤에, 오류였으면 5분 뒤에 다시 찾음. 화면에서는 어두운 바탕만 보임
  const wait = image === null ? DAY : 300;
  return new Response(null, { status: 404, headers: { "Cache-Control": `public, max-age=60, s-maxage=${wait}` } });
}
