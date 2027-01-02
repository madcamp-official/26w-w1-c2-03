"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// 다른 창을 보다가 돌아오면 친구들의 투표와 수정 내용을 새로 불러옴
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);
  return null;
}
