import { notFound } from "next/navigation";
import { NaverMap } from "@/components/naver-map";
import { CheckButton, LoginStatus } from "./check-buttons";

// 개발용 화면: 로그인과 외부 API 키가 되는지 확인. 배포하면 열리지 않음
const CHECKS = [
  { target: "tour", title: "관광지·음식점·숙소 (한국관광공사)", keys: ["DATA_GO_KR_SERVICE_KEY"] },
  { target: "timetable", title: "기차·고속버스·시외버스 시간표 (TAGO)", keys: ["DATA_GO_KR_SERVICE_KEY"] },
  {
    target: "naver",
    title: "자동차 길찾기 (네이버)",
    keys: ["NEXT_PUBLIC_NAVER_MAPS_CLIENT_ID", "NAVER_MAPS_CLIENT_SECRET"],
  },
  { target: "gemini", title: "AI 추천 (Gemini, 하루 무료 횟수가 정해져 있음)", keys: ["GEMINI_API_KEY"] },
];

export default function ApiCheckPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <main className="mx-auto w-full max-w-xl p-8">
      <h1 className="text-2xl font-bold">API 연결 확인</h1>
      <p className="mt-2 text-sm">개발용 화면이에요. 키의 값은 보여주지 않고, 있는지만 확인해요.</p>

      <h2 className="mt-8 font-bold">로그인</h2>
      <LoginStatus />

      <h2 className="mt-8 font-bold">외부 API</h2>
      <ul className="mt-2 flex flex-col gap-3">
        {CHECKS.map(({ target, title, keys }) => {
          const missing = keys.filter((key) => !process.env[key]?.trim());
          return (
            <li key={target} className="rounded-lg border border-gray-300 p-4">
              <p className="font-medium">{title}</p>
              {missing.length > 0 ? (
                <p className="mt-1 break-words text-sm">⬜ .env.local에 {missing.join(", ")} 값이 없어요.</p>
              ) : (
                <CheckButton target={target} />
              )}
            </li>
          );
        })}
      </ul>

      <h2 className="mt-8 font-bold">네이버 지도</h2>
      <div className="mt-2">
        <NaverMap
          showPath
          points={[
            { lat: 37.7519, lng: 128.8761, title: "강릉 시내" },
            { lat: 37.7955, lng: 128.9087, title: "경포 쪽" },
          ]}
        />
      </div>
    </main>
  );
}
