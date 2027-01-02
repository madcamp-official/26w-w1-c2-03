import Link from "next/link";
import { buttonClass, Empty } from "@/components/ui";

// 여행지를 정해야 할 수 있는 단계에서 대신 보여줌
export function NeedDestination({ base }: { base: string }) {
  return (
    <Empty>
      <p className="text-lg font-bold text-ink">여행지를 먼저 확정해 주세요</p>
      <p className="mt-2 mb-5">여행지가 정해지면 그 근처의 장소와 숙소를 추천해 드려요.</p>
      <Link href={`${base}/plan?step=2`} className={buttonClass("accent")}>
        여행지 정하러 가기
      </Link>
    </Empty>
  );
}
