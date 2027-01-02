import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { Badge, buttonClass } from "@/components/ui";

export default function Home() {
  return (
    <>
      <Suspense fallback={<div className="h-[73px] border-b border-line" />}>
        <SiteHeader next="/dashboard" />
      </Suspense>
      <main className="mx-auto w-full max-w-[1240px] px-5">
        <section className="grid items-center gap-10 py-10 lg:grid-cols-[1fr_560px] lg:gap-16 lg:py-14">
          <div>
            <h1 className="text-[26px] leading-[1.45] font-bold break-keep sm:text-[44px]">
              취향도 출발지도 다른 우리,
              <br />
              여행 계획은 한곳에서
            </h1>
            <p className="mt-5 text-lg break-keep text-sub">
              가고 싶은 곳을 모아 투표하고, AI가 만든 일정으로 떠나고, 정산까지 함께 끝내는 국내 그룹
              여행 플래너
            </p>
            <div className="mt-5 flex gap-3">
              <Link href="/dashboard" className={buttonClass("accent")}>
                시작하기
              </Link>
              <a href="#features" className={buttonClass("outline")}>
                둘러보기
              </a>
            </div>
          </div>
          <VoteExample />
        </section>

        <section id="features" className="py-8 pb-16">
          <h2 className="text-2xl font-bold">여행 준비 순서대로 함께 정해요</h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Feature title="여행지 투표" text="각자 후보를 올리고 이동 부담을 비교해 정해요">
              <Row left="강릉" right="3표" strong />
              <Row left="경주" right="1표" />
            </Feature>
            <Feature title="장소와 숙소 선택" text="추천 TOP 10과 직접 추가한 곳에서 골라요">
              <Row left="안목해변" right="✓ 골랐어요" strong />
              <Row left="중앙시장" right="+ 추가" />
            </Feature>
            <Feature title="AI 일정 3가지" text="동선과 예산을 고려한 A/B/C안을 비교해요">
              <div className="grid grid-cols-3 gap-2">
                {["알뜰하게", "여유롭게", "알차게"].map((name, index) => (
                  <div
                    key={name}
                    className={`rounded-lg p-2.5 text-center ${index === 1 ? "bg-accent text-white" : "bg-white"}`}
                  >
                    <p className="text-lg font-bold">{"ABC"[index]}</p>
                    <p className="text-xs">{name}</p>
                  </div>
                ))}
              </div>
            </Feature>
            <Feature title="예약과 정산" text="예약할 곳을 챙기고 쓴 돈을 나눠요">
              <Row left="숙소 예약" right="완료" strong />
              <Row left="저녁 식사" right="1인 18,000원" />
            </Feature>
          </ul>
        </section>
      </main>
    </>
  );
}

// 첫 화면 오른쪽의 예시 그림. 실제 여행 정보가 아님
function VoteExample() {
  const places = [
    ["강릉", "바다 · 평균 2시간 10분", 3],
    ["경주", "역사 · 평균 2시간 40분", 1],
    ["전주", "맛집 · 평균 2시간 20분", 0],
  ] as const;
  return (
    <div className="rounded-2xl bg-accent-soft p-5 sm:p-10">
      <div className="rounded-xl bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <p className="text-lg font-bold">어디로 갈까요?</p>
          <Badge kind="plain">예시 화면</Badge>
        </div>
        <p className="mt-1 text-sm text-sub">고등학교 친구 여행 · 4명 투표 완료</p>
        <ul className="mt-5 flex flex-col gap-4">
          {places.map(([name, info, votes]) => (
            <li key={name}>
              <div className="flex items-baseline justify-between">
                <p className="font-bold">
                  {name} <span className="ml-1 text-[13px] font-normal text-sub">{info}</span>
                </p>
                <p className="text-sm font-bold text-accent">{votes}표</p>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-fill">
                <div className="h-full rounded-full bg-accent" style={{ width: `${votes * 25}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Feature({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <li>
      <div
        aria-hidden
        className="flex h-[150px] flex-col justify-center gap-2 rounded-lg bg-accent-soft px-5"
      >
        {children}
      </div>
      <h3 className="mt-3 text-lg font-bold">{title}</h3>
      <p className="mt-2 text-[15px] break-keep text-sub">{text}</p>
    </li>
  );
}

function Row({ left, right, strong = false }: { left: string; right: string; strong?: boolean }) {
  return (
    <div className="flex justify-between rounded-lg bg-white px-3.5 py-2.5 text-sm">
      <span className="font-bold">{left}</span>
      <span className={strong ? "font-bold text-accent" : "text-sub"}>{right}</span>
    </div>
  );
}
