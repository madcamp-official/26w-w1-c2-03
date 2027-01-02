"use client";

import { useEffect, useRef, useState } from "react";

// 네이버 지도(Maps JavaScript API v3). 번호 마커와, 순서대로 잇는 선을 그림
// 사용 예: <NaverMap points={[{ lat: 37.75, lng: 128.87, title: "강릉" }]} showPath />

export type MapPoint = { lat: number; lng: number; title: string };

// 네이버가 타입을 함께 주지 않아서, 여기서 쓰는 것만 적음
type Overlay = { setMap(map: NaverMapInstance | null): void };
type LatLng = object;
type NaverMapInstance = {
  setCenter(center: LatLng): void;
  setZoom(zoom: number): void;
  fitBounds(bounds: object, margin?: number): void;
  destroy(): void;
};
type NaverMaps = {
  Map: new (element: HTMLElement, options: object) => NaverMapInstance;
  LatLng: new (lat: number, lng: number) => LatLng;
  LatLngBounds: new (sw: LatLng, ne: LatLng) => { extend(point: LatLng): void };
  Marker: new (options: object) => Overlay;
  Polyline: new (options: object) => Overlay;
};
declare global {
  interface Window {
    naver?: { maps?: NaverMaps };
    navermap_authFailure?: () => void;
    moyeoNaverMapReady?: () => void;
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_NAVER_MAPS_CLIENT_ID;
let loading: Promise<NaverMaps> | null = null;

// 지도 스크립트는 한 번만 불러옴
function loadNaverMaps() {
  loading ??= new Promise<NaverMaps>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = (message: string) => {
      loading = null;
      script.remove();
      reject(new Error(message));
    };
    window.moyeoNaverMapReady = () => {
      if (window.naver?.maps) resolve(window.naver.maps);
      else fail("지도를 불러오지 못했어요.");
    };
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(CLIENT_ID ?? "")}&callback=moyeoNaverMapReady`;
    script.async = true;
    script.onerror = () => fail("지도를 불러오지 못했어요.");
    document.head.append(script);
  });
  return loading;
}

export function NaverMap({
  points,
  showPath = false,
  className = "h-80 w-full",
}: {
  points: MapPoint[];
  showPath?: boolean;
  className?: string;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const data = JSON.stringify(points); // 내용이 같으면 지도를 다시 그리지 않게 함

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    let map: NaverMapInstance | null = null;
    // 키가 틀리거나 등록하지 않은 주소에서 열면 네이버가 이 함수를 부름
    window.navermap_authFailure = () =>
      setError("네이버 지도 인증에 실패했어요. 키와 등록한 웹 서비스 주소를 확인해 주세요.");

    loadNaverMaps()
      .then((maps) => {
        if (cancelled || !element.current) return;
        const spots = JSON.parse(data) as MapPoint[];
        const path = spots.map((spot) => new maps.LatLng(spot.lat, spot.lng));
        map = new maps.Map(element.current, {
          center: path[0] ?? new maps.LatLng(36.35, 127.8),
          zoom: path.length ? 13 : 7,
        });
        spots.forEach((spot, index) => {
          const badge = document.createElement("div");
          badge.textContent = String(index + 1);
          badge.style.cssText =
            "width:28px;height:28px;border-radius:50%;background:#2563eb;color:#fff;font:600 14px/28px sans-serif;text-align:center;transform:translate(-50%,-50%)";
          new maps.Marker({ map, position: path[index], title: spot.title, icon: { content: badge } });
        });
        if (path.length > 1) {
          if (showPath) new maps.Polyline({ map, path, strokeColor: "#2563eb", strokeWeight: 4 });
          const bounds = new maps.LatLngBounds(path[0], path[0]);
          path.forEach((point) => bounds.extend(point));
          map.fitBounds(bounds, 40);
        }
      })
      .catch((reason: Error) => {
        if (!cancelled) setError(reason.message);
      });
    return () => {
      cancelled = true;
      map?.destroy();
    };
  }, [data, showPath]);

  const message = CLIENT_ID ? error : "네이버 지도 키(NEXT_PUBLIC_NAVER_MAPS_CLIENT_ID)가 아직 없어요.";
  if (message) return <p role="alert">{message}</p>;
  return <div ref={element} className={className} />;
}
