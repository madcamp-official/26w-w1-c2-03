import { callDataGoKr, readField } from "./datagokr";
import { remember } from "./request";

// 한국관광공사 국문 관광정보 서비스 (KorService2)
const SERVICE = "한국관광공사";

// 모여의 기존 카테고리 안에서 함께 수집할 관광공사 콘텐츠 유형.
// 관광지는 관광지(12)와 문화시설(14)을 포함한다. 여행코스(25)는 별도 코스 유형으로 다룬다.
const CONTENT_TYPES = {
  sight: [12, 14],
  food: [39],
  activity: [28],
  stay: [32],
} as const;

export type TourKind = keyof typeof CONTENT_TYPES;

export type TourSpot = {
  external_id: string;
  name: string;
  address: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  image_url: string | null;
  distance_km?: number | null;
};

const common = { MobileOS: "ETC", MobileApp: "MOYEO", _type: "json" };

function toSpot(row: Parameters<typeof readField>[0]): TourSpot {
  const lat = Number(readField(row, "mapy"));
  const lng = Number(readField(row, "mapx"));
  const hasPoint = lat > 30 && lng > 120; // 좌표가 없으면 0으로 옴
  const address = [readField(row, "addr1"), readField(row, "addr2")].filter(Boolean).join(" ");
  const image = readField(row, "firstimage");

  return {
    external_id: readField(row, "contentid"),
    name: readField(row, "title").slice(0, 100),
    address: address || null,
    phone: readField(row, "tel") || null,
    lat: hasPoint ? lat : null,
    lng: hasPoint ? lng : null,
    // http 그림은 https 화면에서 막힐 수 있음
    image_url: image ? image.replace(/^http:/, "https:") : null,
  };
}

const usable = (spot: TourSpot) => spot.external_id !== "" && spot.name !== "";

function distanceKm(
  from: { lat: number; lng: number },
  to: { lat: number | null; lng: number | null },
): number | null {
  if (to.lat === null || to.lng === null) return null;

  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latDelta = radians(to.lat - from.lat);
  const lngDelta = radians(to.lng - from.lng);
  const rawA =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(from.lat)) *
      Math.cos(radians(to.lat)) *
      Math.sin(lngDelta / 2) ** 2;
  const a = Math.min(1, Math.max(0, rawA));

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// 여러 콘텐츠 유형의 결과를 번갈아 배치해 한 유형이 첫 페이지를 독점하지 않게 한다.
// 수정일(Q)은 서로 다른 콘텐츠 유형 사이의 절대 순위를 비교할 수 없어 유형별 순서를 보존한다.
function interleave<T>(lists: T[][]): T[] {
  const result: T[] = [];
  const maxLength = Math.max(0, ...lists.map((list) => list.length));

  for (let index = 0; index < maxLength; index += 1) {
    for (const list of lists) {
      if (list[index] !== undefined) result.push(list[index]);
    }
  }

  return result;
}

// 한 지점에서 20km 안의 장소를 찾는다.
// 관광공사는 인기 순위를 제공하지 않아 수정일순(Q) 또는 거리순(S)을 사용한다.
// 복수 콘텐츠 유형은 각 유형의 결과를 합친 뒤 중복 제거하고 전역 페이지를 구성한다.
export function searchNearby(
  kind: TourKind,
  center: { lat: number; lng: number },
  { order, page = 1, count = 10 }: { order: "updated" | "distance"; page?: number; count?: number },
) {
  const contentTypes = CONTENT_TYPES[kind];
  const fetchCount = Math.min(page * count, 100);

  return remember(
    `tour:merged:${JSON.stringify({ kind, center, order, page, count })}`,
    60,
    async () => {
      const lists = await Promise.all(
        contentTypes.map(async (contentTypeId) => {
          const params = {
            ...common,
            numOfRows: fetchCount,
            pageNo: 1,
            arrange: order === "distance" ? "S" : "Q",
            mapX: center.lng,
            mapY: center.lat,
            radius: 20_000,
            contentTypeId,
          };

          const rows = await callDataGoKr(
            SERVICE,
            "B551011/KorService2/locationBasedList2",
            params,
          );
          return rows.map(toSpot).filter(usable);
        }),
      );

      const seen = new Set<string>();
      const unique = interleave(lists).filter((spot) => {
        if (seen.has(spot.external_id)) return false;
        seen.add(spot.external_id);
        return true;
      });

      const withDistance = unique.map((spot) => ({
        ...spot,
        distance_km: distanceKm(center, spot),
      }));

      const ordered = order === "distance"
        ? withDistance.toSorted(
            (a, b) => (a.distance_km ?? Number.POSITIVE_INFINITY) -
              (b.distance_km ?? Number.POSITIVE_INFINITY),
          )
        : withDistance;

      const start = (page - 1) * count;
      return ordered.slice(start, start + count);
    },
  );
}

export function searchByKeyword(keyword: string) {
  return remember(`tour:keyword:${keyword}`, 60, async () =>
    (
      await callDataGoKr(SERVICE, "B551011/KorService2/searchKeyword2", {
        ...common,
        numOfRows: 5,
        pageNo: 1,
        arrange: "A",
        keyword,
      })
    )
      .map(toSpot)
      .filter((spot) => usable(spot) && spot.lat !== null),
  );
}

// 지역을 대표하는 사진 한 장의 주소. 없으면 null
// 대표 장소 이름으로 찾고, 못 찾으면 그 지역에서 사진이 있는 관광지를 씀
export async function findRegionPhoto(
  region: { name: string; lat: number; lng: number },
  keyword?: string,
): Promise<string | null> {
  return remember(`tour:photo:${region.name}`, 60 * 24, async () => {
    if (keyword) {
      const rows = await callDataGoKr(SERVICE, "B551011/KorService2/searchKeyword2", {
        ...common,
        numOfRows: 30,
        pageNo: 1,
        arrange: "O", // 사진이 있는 곳만 제목순
        keyword,
      });
      const shortName = region.name.split(" ").at(-1)!;
      const score = (row: (typeof rows)[number]) =>
        (readField(row, "contenttypeid") === "12" ? 0 : 1000) +
        (readField(row, "addr1").includes(shortName) ? 0 : 500) +
        // 출처만 밝히면 되는 사진(Type1)을 먼저 씀
        (readField(row, "cpyrhtDivCd") === "Type1" ? 0 : 5) +
        readField(row, "title").length; // "경복궁 야간관람"보다 "경복궁"
      const best = rows.filter((row) => readField(row, "firstimage")).toSorted((a, b) => score(a) - score(b))[0];
      if (best) return toSpot(best).image_url;
    }

    const nearby = await searchNearby("sight", region, { order: "distance", count: 10 });
    return nearby.find((spot) => spot.image_url)?.image_url ?? null;
  });
}
