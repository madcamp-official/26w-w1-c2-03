import { badRequest } from "@/lib/api/http";
import { searchByKeyword } from "@/lib/external/tour";
import { findRegion, nearestRegion, type Region } from "./regions";

export type Location = { name: string; lat: number; lng: number; region: Region | null };

// 장소 이름(과 있으면 좌표)을 지도 위의 한 점으로 바꿈
// 1) 저장된 좌표 2) 시·군 이름 3) 관광공사 검색 순서로 찾음
export async function locate(
  name: string,
  lat?: number | null,
  lng?: number | null,
): Promise<Location> {
  const named = findRegion(name);
  if (lat != null && lng != null) {
    return { name, lat, lng, region: nearestRegion({ lat, lng }) ?? named };
  }
  if (named) return { name, lat: named.lat, lng: named.lng, region: named };
  const [found] = await searchByKeyword(name);
  if (found?.lat != null && found.lng != null) {
    const point = { lat: found.lat, lng: found.lng };
    return { name, ...point, region: nearestRegion(point) };
  }
  throw badRequest(
    `"${name}"의 위치를 찾지 못했어요. "강릉"처럼 시·군 이름을 넣어 주세요`,
    "LOCATION_NOT_FOUND",
  );
}
