import { photoOf } from "@/lib/geo/landmarks";

const SIZE = { top: "h-[760px]", tall: "h-[1250px]", full: "h-full min-h-dvh" };

// 화면 위쪽에 깔리는 지역 사진. 아래로 갈수록 어두워져서 내용과 이어짐
// 사진을 못 불러오면 어두운 바탕만 보임 (깨진 그림이 나오지 않게 배경으로 그림)
// full은 화면 전체, tall은 지도처럼 긴 내용 뒤까지. fade를 주면 서서히 나타남
export function Backdrop({
  region,
  size = "top",
  fade = false,
}: {
  region?: string | null;
  size?: keyof typeof SIZE;
  fade?: boolean;
}) {
  const photo = photoOf(region) ?? photoOf("제주");
  return (
    <div aria-hidden className={`absolute inset-x-0 top-0 -z-10 overflow-hidden bg-night ${SIZE[size]} ${fade ? "transition-opacity duration-500 starting:opacity-0" : ""}`}>
      <div className="absolute inset-0 bg-[linear-gradient(160deg,#2b4a55,#16262c_60%)]" />
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${photo}")` }} />
      <div
        className={`absolute inset-0 ${
          size === "full"
            ? "bg-[linear-gradient(180deg,rgb(11_18_21/0.5),rgb(11_18_21/0.35)_45%,rgb(11_18_21/0.8))]"
            : "bg-[linear-gradient(180deg,rgb(11_18_21/0.5),rgb(11_18_21/0.45)_30%,rgb(11_18_21/0.82)_62%,#0b1215)]"
        }`}
      />
    </div>
  );
}
