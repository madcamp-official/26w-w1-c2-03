"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { buttonClass, ErrorText, inputClass } from "@/components/ui";
import { callApi } from "@/lib/call-api";

export type Conditions = {
  departure_place: string | null;
  preferred_mode: "car" | "transit" | null;
  preferences: string[];
};

const MODES = [
  ["transit", "대중교통"],
  ["car", "자가용"],
  [null, "상관없음"],
] as const;
const LIKES = ["맛집", "관광", "카페", "사진", "액티비티", "휴양", "자연"];

// 내 출발지, 이동수단, 취향 입력. firstTime은 초대에 막 참여했을 때의 화면
export function ConditionsForm({
  tripId,
  saved,
  firstTime = false,
}: {
  tripId: string;
  saved: Conditions;
  firstTime?: boolean;
}) {
  const router = useRouter();
  const [place, setPlace] = useState(saved.departure_place ?? "");
  const [mode, setMode] = useState(saved.preferred_mode);
  const [likes, setLikes] = useState(saved.preferences);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const planPath = `/trips/${tripId}/plan`;

  function edit(change: () => void) {
    setDone(false);
    change();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const departure = place.trim() || null;
    try {
      await callApi("PATCH", `/api/trips/${tripId}/members/me`, {
        preferred_mode: mode,
        preferences: likes,
        // 출발지를 보내면 저장된 좌표가 지워지므로 바뀌었을 때만 보냄
        ...(departure !== saved.departure_place && { departure_place: departure }),
      });
      if (firstTime) return window.location.replace(planPath);
      setDone(true);
      router.refresh();
    } catch (reason) {
      setError((reason as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5 text-[13px] font-medium text-sub">
        출발지
        <input
          value={place}
          onChange={(event) => edit(() => setPlace(event.target.value))}
          maxLength={100}
          placeholder="예: 광주 광산구"
          className={inputClass}
        />
      </label>
      <Chips legend="선호 이동수단">
        {MODES.map(([value, name]) => (
          <Chip key={name} on={mode === value} onClick={() => edit(() => setMode(value))}>
            {name}
          </Chip>
        ))}
      </Chips>
      <Chips legend="여행 취향 (여러 개 선택)">
        {[...new Set([...LIKES, ...saved.preferences])].map((name) => (
          <Chip
            key={name}
            on={likes.includes(name)}
            onClick={() =>
              edit(() =>
                setLikes(likes.includes(name) ? likes.filter((like) => like !== name) : [...likes, name]),
              )
            }
          >
            {name}
          </Chip>
        ))}
      </Chips>
      <ErrorText>{error}</ErrorText>
      <p role="status" className="text-sm text-accent empty:hidden">
        {done && "저장했어요."}
      </p>
      {firstTime ? (
        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:justify-between sm:border-t sm:border-line sm:pt-6">
          <Link href={planPath} className={buttonClass("outline")}>
            나중에 입력
          </Link>
          <button type="submit" disabled={busy} className={buttonClass("accent")}>
            {busy ? "저장하는 중..." : "저장하고 여행 보기"}
          </button>
        </div>
      ) : (
        <button type="submit" disabled={busy} className={buttonClass("outline")}>
          {busy ? "저장하는 중..." : "내 조건 저장"}
        </button>
      )}
    </form>
  );
}

function Chips({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="text-[13px] font-medium text-sub">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-9 cursor-pointer rounded-full border px-3.5 text-sm font-medium ${
        on ? "border-ink bg-ink text-white" : "border-line bg-white text-sub"
      }`}
    >
      {children}
    </button>
  );
}
