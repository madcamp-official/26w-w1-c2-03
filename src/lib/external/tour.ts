import { callDataGoKr, readField } from "./datagokr";
import { remember } from "./request";

// 한국관광공사 국문 관광정보 서비스 (KorService2)

const SERVICE = "한국관광공사";

// 관광공사의 콘텐츠 종류 번호
const CONTENT_TYPE = { sight: 12, food: 39, activity: 28, stay: 32 } as const;
export type TourKind = keyof typeof CONTENT_TYPE;

export type TourSpot = {
  external_id: string;
  name: string;
  address: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  image_url: string | null;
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

// 한 지점에서 20km 안의 장소를 찾음 (사진이 있는 곳만)
// 관광공사는 인기 순위를 주지 않아서 수정일순(Q) 또는 거리순(S)만 가능
export function searchNearby(
  kind: TourKind,
  center: { lat: number; lng: number },
  { order, page = 1, count = 10 }: { order: "updated" | "distance"; page?: number; count?: number },
) {
  const params = {
    ...common,
    numOfRows: count,
    pageNo: page,
    arrange: order === "distance" ? "S" : "Q",
    mapX: center.lng,
    mapY: center.lat,
    radius: 20_000,
    contentTypeId: CONTENT_TYPE[kind],
  };
  return remember(`tour:${JSON.stringify(params)}`, 60, async () =>
    (await callDataGoKr(SERVICE, "B551011/KorService2/locationBasedList2", params))
      .map(toSpot)
      .filter(usable),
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
