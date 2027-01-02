import { RegionRing } from "@/components/region-ring";
import { PublicHeader } from "@/components/site-header";
import { panelClass, SectionTitle, wrapClass } from "@/components/ui";

// 위쪽 메뉴의 "여행 코스, 단체 여행, 모여 소개"가 가리키는 짧은 소개
const ABOUT = [
  ["course", "여행 코스", "담아 둔 장소를 가까운 곳끼리 묶어 일정을 세 가지로 만들어요. 비교해 보고 마음에 드는 것을 고쳐서 써요."],
  ["together", "단체 여행", "링크 하나로 친구를 부르고, 각자 출발지와 취향을 적어요. 여행지도 숙소도 한 표씩 투표해서 정해요."],
  ["about", "모여 소개", "모여는 취향도 출발지도 다른 사람들이 국내 여행을 함께 정하는 곳이에요. 예약과 예산까지 한곳에서 챙겨요."],
];

export default function Home() {
  return (
    <>
      {/* 사진이 메뉴 뒤까지 올라오도록 메뉴를 사진 위에 겹침 */}
      <div className="fixed inset-x-0 top-0 z-30">
        <PublicHeader />
      </div>
      <main className="flex-1">
        <RegionRing />
        <section className={`flex flex-col gap-6 py-16 ${wrapClass}`}>
          <SectionTitle>고르는 순간부터 함께해요</SectionTitle>
          <ul className="grid gap-4 md:grid-cols-3">
            {ABOUT.map(([id, title, text]) => (
              <li key={id} id={id} className={`scroll-mt-32 p-6 ${panelClass}`}>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-2.5 text-[15px] text-sub">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
