"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { photoOf } from "@/lib/geo/landmarks";

// 여행지를 고르는 대한민국 지도. 배경 사진 위에 유리처럼 비치게 그림
// 외곽선: 통계청 행정구역 경계(github.com/southkorea/southkorea-maps)를 단순하게 만든 것

export type MapRegion = {
  name: string;
  d: string; // 외곽선
  x: number;
  y: number;
  box: number[]; // 사진을 채울 네모: x, y, 너비, 높이
  major: boolean; // 인기 여행지나 후보
  province: number; // 속한 시·도 (land의 순서)
};

const VIEW = { x: -60, y: 12, width: 930, height: 964 };
// 후보가 아니어도 이름을 보여줄 곳. 모두 쓰면 글자가 겹침
const NAMED = ["서울", "춘천", "속초", "강릉", "태안", "단양", "안동", "전주", "경주", "부산", "여수", "제주"];
// 울릉도와 독도는 오른쪽 아래 상자에 크게 그림
const ISLAND = "translate(-950 300) scale(2)";

export function DestinationMap({
  land,
  regions,
  votes,
  active,
  onActive,
  onClear,
  children,
}: {
  land: string[];
  regions: MapRegion[];
  votes: Record<string, number>; // 후보의 이름과 표 수
  active: string | null;
  onActive: (name: string) => void;
  onClear: () => void; // 마우스가 지도를 벗어남
  children?: ReactNode; // 고른 지역의 사진 카드
}) {
  const [pinned, setPinned] = useState(false); // 누른 지역은 마우스를 옮겨도 그대로 둠
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(leaving.current);
    },
    [],
  );
  const stopWaiting = () => clearTimeout(timer.current);
  const shown = regions.find((region) => region.name === active);
  // 시·군 선은 마우스가 있는 시·도에만 그림. 마우스가 없으면(터치 화면 등) 고른 지역의 시·도
  const [near, setNear] = useState<number | null>(null);
  const opened = near ?? shown?.province;

  // 사진 카드의 버튼을 누르러 가는 길에 다른 지역을 스쳐도 바뀌지 않게 잠깐 기다림
  function hover(name: string) {
    stopWaiting();
    if (!pinned) timer.current = setTimeout(() => onActive(name), active ? 140 : 0);
  }
  function pick(name: string) {
    stopWaiting();
    setPinned(true);
    onActive(name);
  }

  const shape = (region: MapRegion) => (
    <Shape
      key={region.name}
      region={region}
      on={region.name === active}
      open={region.province === opened}
      onNear={() => setNear(region.province)}
      votes={votes[region.name]}
      onHover={hover}
      onLeave={stopWaiting}
      onPick={pick}
      onLook={onActive}
    />
  );

  const main = regions.filter((region) => region.name !== "울릉");
  const ulleung = regions.find((region) => region.name === "울릉");
  const labels = main.filter(({ name }) => name === active || name in votes || NAMED.includes(name));
  const placeLeft = shown ? shown.x < 400 && shown.name !== "울릉" : false;

  return (
    <div
      className="flex flex-col gap-4"
      onPointerEnter={() => clearTimeout(leaving.current)}
      // 지도와 사진 카드를 모두 벗어나면 지도만 남김. 터치는 제외하고, 카드로 가는 길의 틈은 잠깐 기다림
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        stopWaiting();
        leaving.current = setTimeout(() => {
          setPinned(false);
          setNear(null);
          onClear();
        }, 300);
      }}
    >
      <div
        className="relative mx-auto aspect-[930/964] w-full max-w-[520px] lg:max-w-[760px]"
        onMouseEnter={() => setPinned(false)}
      >
        <svg
          viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
          className="size-full drop-shadow-[0_10px_30px_rgb(0_0_0/0.35)]"
          role="group"
          aria-label="대한민국 지도에서 여행지 고르기"
        >
          <g className="fill-white/15 stroke-white/55 stroke-1" strokeLinejoin="round">
            {land.map((d, index) => (
              <path key={index} d={d} />
            ))}
          </g>
          <g strokeLinejoin="round">{main.map(shape)}</g>
          <g strokeLinejoin="round">
            <rect x="672" y="715" width="186" height="118" rx="18" className="fill-night/45 stroke-white/30" />
            <g transform={ISLAND}>{ulleung && shape(ulleung)}</g>
            <path d="M808 752l9-5 5 9-9 5ZM826 760l7-4 4 7-7 4Z" className="fill-white/70" />
          </g>
          {shown && photoOf(shown.name) && (
            <g className="pointer-events-none" transform={shown.name === "울릉" ? ISLAND : undefined}>
              <clipPath id="active-region">
                <path d={shown.d} />
              </clipPath>
              <image
                key={shown.name}
                href={photoOf(shown.name)!}
                x={shown.box[0]}
                y={shown.box[1]}
                width={shown.box[2]}
                height={shown.box[3]}
                preserveAspectRatio="xMidYMid slice"
                clipPath="url(#active-region)"
              />
              <path d={shown.d} fill="none" className="stroke-white stroke-[3]" strokeLinejoin="round" />
            </g>
          )}
          <g
            aria-hidden
            className="pointer-events-none fill-white stroke-night/75 text-[29px] font-semibold lg:text-[19px]"
            strokeWidth="5"
            strokeLinejoin="round"
            paintOrder="stroke"
            textAnchor="middle"
          >
            {labels.map((region) => (
              <text key={region.name} x={region.x} y={region.y + 7}>
                {region.name}
                {region.name in votes && <tspan dx="6" className="font-bold">{votes[region.name]}표</tspan>}
              </text>
            ))}
            <text x="718" y="815" className="text-[22px] lg:text-[15px]">
              울릉도
            </text>
            <text x="815" y="815" className="text-[22px] lg:text-[15px]">
              독도
            </text>
          </g>
        </svg>
        {/* 넓은 화면에서는 지역 바로 옆에 사진 카드가 뜸 */}
        {shown && children && (
          <div
            className="absolute z-10 w-[270px] -translate-y-1/2 max-lg:hidden"
            style={{
              top: shown.name === "울릉" ? "50%" : `${Math.min(78, Math.max(20, ((shown.y - VIEW.y) / VIEW.height) * 100))}%`,
              ...(shown.name === "울릉"
                ? { right: 0 }
                : placeLeft
                  ? { right: `${100 - ((shown.box[0] - 14 - VIEW.x) / VIEW.width) * 100}%` }
                  : { left: `${((shown.box[0] + shown.box[2] + 14 - VIEW.x) / VIEW.width) * 100}%` }),
            }}
          >
            {children}
          </div>
        )}
      </div>
      {shown && children ? (
        <div className="lg:hidden">{children}</div>
      ) : (
        <p className="text-center text-sm font-medium">
          <span className="max-lg:hidden">지역 위로 마우스를 올려 보세요. 그곳의 풍경이 나타나요.</span>
          <span className="lg:hidden">지도에서 지역을 눌러 보세요. 그곳의 풍경이 나타나요.</span>
        </p>
      )}
    </div>
  );
}

function Shape({
  region,
  on,
  open,
  onNear,
  votes,
  onHover,
  onLeave,
  onPick,
  onLook,
}: {
  region: MapRegion;
  on: boolean;
  open: boolean; // 시·군 선을 보여줄지
  onNear: () => void;
  votes?: number; // 후보일 때만 있음
  onHover: (name: string) => void;
  onLeave: () => void;
  onPick: (name: string) => void;
  onLook: (name: string) => void;
}) {
  const { name } = region;
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={on}
      aria-label={votes === undefined ? name : `${name}, 후보, ${votes}표`}
      onMouseEnter={() => {
        onNear();
        onHover(name);
      }}
      onMouseLeave={onLeave}
      onFocus={(event) => {
        if (!event.currentTarget.matches(":focus-visible")) return;
        onNear();
        onLook(name);
      }}
      onClick={() => onPick(name)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onPick(name);
      }}
      className="group/region cursor-pointer outline-none"
    >
      <path
        d={region.d}
        className={`transition-[fill] duration-200 group-focus-visible/region:stroke-[5] ${
          on
            ? "fill-white/80 stroke-white stroke-[3.5]"
            : votes !== undefined
              ? "fill-accent stroke-white stroke-1"
              : region.major
                ? "fill-white/40 stroke-white stroke-[0.8] group-hover/region:fill-white/65"
                : open
                  ? "fill-white/10 stroke-white stroke-[0.8] group-hover/region:fill-white/55"
                  : "fill-transparent stroke-transparent"
        }`}
      />
      {/* 작은 지역도 누르기 쉽게 보이지 않는 동그라미를 둠 */}
      {/* 모든 지역에 두면 이웃 지역을 가려서 인기 여행지에만 둠 */}
      {region.major && <circle cx={region.x} cy={region.y} r="17" fill="transparent" />}
    </g>
  );
}
