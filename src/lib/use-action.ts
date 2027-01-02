"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

// 버튼을 눌러 API를 부르고, 끝나면 화면의 내용을 새로 불러옴
// run은 성공하면 true. busy는 새 내용이 보일 때까지 true라서 두 번 눌리지 않음
export function useAction() {
  const router = useRouter();
  const [working, setWorking] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState("");

  async function run(work: () => Promise<unknown>) {
    setError("");
    setWorking(true);
    try {
      await work();
      return true;
    } catch (reason) {
      setError((reason as Error).message);
      return false;
    } finally {
      startRefresh(() => router.refresh());
      setWorking(false);
    }
  }

  return { run, error, busy: working || refreshing };
}
