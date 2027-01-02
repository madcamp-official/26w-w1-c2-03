"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Backdrop } from "@/components/backdrop";
import { buttonClass, Notice } from "@/components/ui";

// 화면을 그리다 예상하지 못한 오류가 났을 때 보이는 안내
export default function ErrorPage({ error }: { error: unknown }) {
  useEffect(() => console.error(error), [error]);
  return (
    <>
      <Backdrop />
      <Notice title="화면을 불러오지 못했어요">
        <p>저장한 내용은 그대로 있어요. 다시 불러와 주세요.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className={buttonClass("accent")}>
            다시 불러오기
          </button>
          <Link href="/dashboard" className={buttonClass("outline")}>
            내 여행으로 가기
          </Link>
        </div>
      </Notice>
    </>
  );
}
