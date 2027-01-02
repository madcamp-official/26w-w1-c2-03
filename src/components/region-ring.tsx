"use client";

import Link from "next/link";
import { useState } from "react";
import { landmarkOf, photoOf } from "@/lib/geo/landmarks";
import { Icon } from "./icons";
import { buttonClass } from "./ui";

const REGIONS = ["제주", "서울", "춘천", "강릉", "경주", "속초", "부산"];
const COUNT = REGIONS.length;
const STEP = 13.8; // 카드 사이의 각도
const SIDE = 4; // 가운데에서 양옆으로 보이는 카드 수

// 첫 화면: 지역 사진이 둥글게 펼쳐지고, 고른 지역이 화면 전체의 배경이 됨
export function RegionRing() {
  const [turn, setTurn] = useState(0); // 몇 칸 돌렸는지. 계속 한쪽으로 돌릴 수 있게 나머지를 구하지 않음
  const at = (index: number) => REGIONS[((index % COUNT) + COUNT) % COUNT];
  const current = at(turn);
  const spot = landmarkOf(current)!.spot;

  return (
    <section id="places" className="flex min-h-dvh flex-col overflow-hidden pt-[88px] sm:pt-[110px]">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-dvh min-h-[820px] overflow-hidden bg-[linear-gradient(160deg,#2b4a55,#16262c_60%)]">
        {REGIONS.map((region) => (
          <div
            key={region}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ${region === current ? "opacity-100" : "opacity-0"}`}
            style={{ backgroundImage: `url("${photoOf(region)}")` }}
          />
        ))}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(11_18_21/0.45),rgb(11_18_21/0.3)_45%,rgb(11_18_21/0.45)_75%,#0b1215)]" />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 text-center">
        <p className="text-[46px] leading-tight font-bold sm:text-[62px]">MOYEO</p>
        <h1 className="mt-3 text-[23px] leading-normal font-semibold sm:text-[32px]">
          떠나고 싶은 대한민국,
          <br />
          우리 함께 여행할까요?
        </h1>
        <p className="mt-3 text-[15px] font-medium text-white/90">
          숨겨진 골목부터 꼭 가보고 싶었던 명소까지,
          <br />
          우리의 취향을 모아 하나의 여행으로.
        </p>
        <Link href="/dashboard" className={buttonClass("accent", "mt-6 min-h-[52px] px-9 text-base")}>
          시작하기
        </Link>
      </div>

      <div className="relative h-[280px] [--card:150px] [--ring:700px] [perspective:1000px] sm:h-[330px] sm:[--card:192px] sm:[--ring:900px]">
        {Array.from({ length: SIDE * 2 + 3 }, (_, index) => turn + index - SIDE - 1).map((index) => {
          const offset = index - turn;
          const angle = (offset * STEP * Math.PI) / 180;
          const region = at(index);
          const on = offset === 0;
          const shown = Math.abs(offset) <= SIDE;
          return (
            <button
              key={index}
              type="button"
              tabIndex={Math.abs(offset) < 3 ? 0 : -1}
              aria-hidden={Math.abs(offset) > 3}
              aria-current={on ? "true" : undefined}
              aria-label={`${region} ${landmarkOf(region)!.spot} 보기`}
              onClick={() => setTurn(index)}
              className={`absolute top-5 left-1/2 ml-[calc(var(--card)/-2)] flex aspect-[192/272] w-[var(--card)] cursor-pointer flex-col justify-end overflow-hidden rounded-2xl bg-[#31474f] bg-cover bg-center p-4 text-left transition-[transform,opacity] duration-500 ${
                on ? "ring-3 ring-white" : ""
              } ${shown ? "" : "pointer-events-none opacity-0"}`}
              style={{
                backgroundImage: `linear-gradient(180deg, transparent 45%, rgb(11 18 21 / 0.75)), url("${photoOf(region)}")`,
                // 소수점 끝자리가 서버와 브라우저에서 다르지 않게 줄임
                transform: `translateX(calc(var(--ring) * ${Math.sin(angle).toFixed(4)})) translateZ(calc(var(--ring) * ${(1 - Math.cos(angle)).toFixed(4)})) rotateY(${(-offset * STEP).toFixed(1)}deg)`,
              }}
            >
              <span className="text-2xl leading-tight font-bold">{region}</span>
              <span className="text-[13px] font-semibold">{landmarkOf(region)!.spot}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-5 pt-2 pb-8">
        <RoundButton name="prev" label="이전 여행지" onClick={() => setTurn(turn - 1)} />
        <p aria-live="polite" className="min-w-36 text-center font-semibold">
          {current} {spot}
        </p>
        <RoundButton name="next" label="다음 여행지" onClick={() => setTurn(turn + 1)} />
      </div>
    </section>
  );
}

const RoundButton = ({ name, label, onClick }: { name: "prev" | "next"; label: string; onClick: () => void }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-field transition-colors hover:bg-white/20"
  >
    <Icon name={name} className="size-5" />
  </button>
);
