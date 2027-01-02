import { ApiError } from "@/lib/api/http";
import { callExternal, externalError, keyRejected, quotaError, requireKey } from "./request";

// 네이버 지도 Directions 5: 자동차 경로

const SERVICE = "네이버 길찾기";
type Point = { lat: number; lng: number };

export type CarRoute = {
  duration_minutes: number;
  distance_m: number;
  toll_fare: number;
  fuel_price: number;
};

export async function getCarRoute(from: Point, to: Point): Promise<CarRoute> {
  const url = new URL("https://maps.apigw.ntruss.com/map-direction/v1/driving");
  url.searchParams.set("start", `${from.lng},${from.lat}`);
  url.searchParams.set("goal", `${to.lng},${to.lat}`);
  url.searchParams.set("option", "trafast");
  const { status, text } = await callExternal(SERVICE, url, {
    headers: {
      "x-ncp-apigw-api-key-id": requireKey(SERVICE, "NEXT_PUBLIC_NAVER_MAPS_CLIENT_ID"),
      "x-ncp-apigw-api-key": requireKey(SERVICE, "NAVER_MAPS_CLIENT_SECRET"),
    },
  });
  if (status === 401 || status === 403) throw keyRejected(SERVICE, "NAVER_MAPS_CLIENT_SECRET");
  if (status === 429) throw quotaError(SERVICE);

  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw externalError(SERVICE, `JSON이 아닌 응답 (HTTP ${status})`);
  }
  // 1: 출발지와 도착지가 같음, 2: 도로 근처가 아님, 3: 길이 없음(섬 등)
  if ([1, 2, 3].includes(json.code)) {
    throw new ApiError(400, "ROUTE_NOT_FOUND", "자동차로 갈 수 있는 길을 찾지 못했어요");
  }
  const summary = json.route?.trafast?.[0]?.summary;
  if (json.code !== 0 || !summary) {
    throw externalError(SERVICE, `HTTP ${status}, 결과 코드 ${json.code ?? "없음"}`);
  }
  return {
    duration_minutes: Math.round(summary.duration / 60_000), // 밀리초로 옴
    distance_m: summary.distance,
    toll_fare: summary.tollFare ?? 0,
    fuel_price: summary.fuelPrice ?? 0,
  };
}
