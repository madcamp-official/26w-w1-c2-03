import { api, badRequest, notFound, ok } from "@/lib/api/http";
import { todayInKorea } from "@/lib/date";
import { getCarRoute } from "@/lib/external/naver";
import { askAI, objectSchema } from "@/lib/external/openai";
import { getTimetables } from "@/lib/external/tago";
import { searchNearby } from "@/lib/external/tour";
import { findRegion } from "@/lib/geo/regions";

// 개발용: 외부 API 키가 맞는지 실제로 한 번 불러 봄. /api-check 화면에서 씀
// 배포한 곳에서는 누구나 불러 쓰지 못하도록 막혀 있음
export const POST = api(async (request) => {
  if (process.env.NODE_ENV !== "development") throw notFound();
  const from = findRegion("서울")!;
  const to = findRegion("강릉")!;
  switch (new URL(request.url).searchParams.get("target")) {
    case "tour": {
      const spots = await searchNearby("sight", to, { order: "updated" });
      return ok(`강릉 관광지 ${spots.length}곳: ${spots.slice(0, 3).map((spot) => spot.name).join(", ")}`);
    }
    case "naver": {
      const route = await getCarRoute(from, to);
      return ok(`서울 → 강릉 자동차 ${route.duration_minutes}분, 통행료 ${route.toll_fare}원`);
    }
    case "timetable": {
      // 강릉은 시외버스 목록에 대표 터미널이 없어서, 시외버스는 정선으로 확인함
      const load = (region: typeof to) =>
        getTimetables({ name: "서울", region: from }, { name: region.name, region }, todayInKorea());
      const [gangneung, jeongseon] = await Promise.all([load(to), load(findRegion("정선")!)]);
      const tables = [
        ...gangneung.filter(({ kind }) => kind !== "intercity_bus"),
        ...jeongseon.filter(({ kind }) => kind === "intercity_bus"),
      ];
      const label = { train: "기차", express_bus: "고속버스", intercity_bus: "시외버스" };
      return ok(
        tables
          .map(({ kind, options, failed }) => `${label[kind]} ${failed ? "조회 실패" : `${options.length}편`}`)
          .join(", "),
      );
    }
    case "openai": {
      const answer = await askAI({
        name: "key_check",
        instructions: "강릉을 소개하는 한국어 한 문장을 적어 주세요.",
        input: { city: "강릉" },
        schema: objectSchema({ sentence: { type: "string" } }),
        parse: (value) => (value as { sentence?: string }).sentence || null,
      });
      return ok(answer);
    }
  }
  throw badRequest("target을 확인해 주세요");
});
