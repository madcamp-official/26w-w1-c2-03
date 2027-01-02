"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { buttonClass, inputClass } from "@/components/ui";

const noChange = () => () => {};

export function InviteLink({ title, url }: { title: string; url: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  // 휴대폰처럼 공유 창이 있는 기기에서만 공유 버튼을 보여줌 (카카오톡도 그 안에 나옴)
  const canShare = useSyncExternalStore(noChange, () => "share" in navigator, () => false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("링크를 복사했어요. 친구에게 보내 주세요.");
    } catch {
      input.current?.select();
      setMessage("자동으로 복사하지 못했어요. 선택된 링크를 직접 복사해 주세요.");
    }
  }

  async function share() {
    try {
      await navigator.share({ title: `${title} 초대`, url });
    } catch {
      // 공유 창을 그냥 닫은 경우라 할 일이 없음
    }
  }

  return (
    <>
      <input
        ref={input}
        readOnly
        value={url}
        aria-label="초대 링크"
        onFocus={(event) => event.target.select()}
        className={`${inputClass} border-soft bg-soft`}
      />
      <div className="flex gap-2">
        <button type="button" onClick={copy} className={buttonClass("ink", "flex-1")}>
          링크 복사
        </button>
        {canShare && (
          <button type="button" onClick={share} className={buttonClass("outline", "flex-1")}>
            공유하기
          </button>
        )}
      </div>
      <p role="status" className="text-sm text-accent empty:hidden">
        {message}
      </p>
    </>
  );
}
