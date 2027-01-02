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
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_NAVER_MAPS_CLIENT_ID;
let loading: Promise<NaverMaps> | null = null;
const AUTH_ERROR = "네이버 지도 인증에 실패해서 위치만 간단히 그렸어요.";
let authFailed = false; // 한 번 실패하면 페이지를 새로 열 때까지 지도를 쓸 수 없음

// 지도 스크립트는 한 번만 불러옴
function loadNaverMaps() {
  loading ??= new Promise<NaverMaps>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = (message: string) => {
      loading = null;
      script.remove();
      reject(new Error(message));
    };
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(CLIENT_ID ?? "")}`;
    script.async = true;
    // 네이버의 callback은 지도가 준비되기 전에 불려서, 파일을 다 읽은 때(onload)를 기다림
    script.onload = () => {
      if (window.naver?.maps) resolve(window.naver.maps);
      else fail("지도를 불러오지 못했어요.");
    };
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
    window.navermap_authFailure = () => {
      console.error("네이버 지도 인증 실패: 키와, 네이버 클라우드에 등록한 Web 서비스 URL을 확인하세요");
      authFailed = true;
      setError(AUTH_ERROR);
    };

    loadNaverMaps()
      .then((maps) => {
        if (cancelled || !element.current) return;
        if (authFailed) throw new Error(AUTH_ERROR);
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
            "width:28px;height:28px;border-radius:50%;background:#20343b;color:#fff;border:2px solid #fff;box-sizing:border-box;font:600 13px/24px sans-serif;box-shadow:0 2px 8px rgb(0 0 0/.35);text-align:center;transform:translate(-50%,-50%)";
          new maps.Marker({ map, position: path[index], title: spot.title, icon: { content: badge } });
        });
        if (path.length > 1) {
          if (showPath) new maps.Polyline({ map, path, strokeColor: "#20343b", strokeWeight: 4 });
          const bounds = new maps.LatLngBounds(path[0], path[0]);
          path.forEach((point) => bounds.extend(point));
          map.fitBounds(bounds, 40);
        }
      })
      .catch((reason: Error) => {
        console.error("네이버 지도 오류", reason);
        if (!cancelled) setError(authFailed ? AUTH_ERROR : "지도를 불러오지 못해서 위치만 간단히 그렸어요.");
      });
    return () => {
      cancelled = true;
      try {
        map?.destroy();
      } catch {
        // 인증에 실패하면 네이버가 지도 기능을 지워 버려서 destroy에서 오류가 남. 그냥 두면 화면 전체가 멈춤
      }
    };
  }, [data, showPath]);

  if (!CLIENT_ID || error) {
    return (
      <div>
        <SketchMap points={points} showPath={showPath} className={className} />
        <p className="mt-2 text-[13px] text-sub">
          {error || "위치만 간단히 그린 그림이에요. 네이버 지도 키를 넣으면 진짜 지도가 나와요."}
        </p>
      </div>
    );
  }
  return <div ref={element} className={`overflow-hidden rounded-[14px] text-deep ${className}`} />;
}

// 지도를 쓸 수 없을 때, 장소끼리의 위치와 순서를 간단히 그림
function SketchMap({ points, showPath, className }: { points: MapPoint[]; showPath: boolean; className: string }) {
  const width = 480;
  const height = 320;
  const lats = points.map((point) => point.lat);
  const lngs = points.map((point) => point.lng);
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
  const shrink = Math.cos((middle(lats) * Math.PI) / 180); // 경도 1도는 위도 1도보다 짧음
  const spanX = Math.max((Math.max(...lngs) - Math.min(...lngs)) * shrink, 0.004);
  const spanY = Math.max(Math.max(...lats) - Math.min(...lats), 0.004);
  const scale = Math.min((width - 140) / spanX, (height - 110) / spanY);
  // 반올림하지 않으면 서버와 브라우저의 소수점 끝자리가 달라 경고가 남
  const spots = points.map((point) => ({
    title: point.title,
    x: Math.round(width / 2 + (point.lng - middle(lngs)) * shrink * scale),
    y: Math.round(height / 2 - 8 - (point.lat - middle(lats)) * scale),
  }));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={points.length ? `위치 그림: ${points.map((point) => point.title).join(", ")}` : "위치 그림"}
      className={`rounded-[14px] bg-[#27363b] ${className}`}
    >
      {points.length === 0 && (
        <text x={width / 2} y={height / 2} textAnchor="middle" fontSize="15" fill="#c8d2d4">
          표시할 위치가 아직 없어요
        </text>
      )}
      {showPath && (
        <polyline
          points={spots.map(({ x, y }) => `${x},${y}`).join(" ")}
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
        />
      )}
      {spots.map(({ title, x, y }, index) => (
        <g key={index} textAnchor="middle">
          <circle cx={x} cy={y} r="13" fill="#ffffff" />
          <text x={x} y={y + 5} fontSize="13" fontWeight="700" fill="#20343b">
            {index + 1}
          </text>
          <text x={x} y={y + 29} fontSize="12" fontWeight="600" fill="#ffffff" stroke="#27363b" strokeWidth="3" paintOrder="stroke">
            {title.length > 9 ? `${title.slice(0, 8)}…` : title}
          </text>
        </g>
      ))}
    </svg>
  );
}
