"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { buttonClass, ErrorText, inputClass, panelClass } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { formatNights } from "@/lib/format";

const MAX_PEOPLE = 30;

export function NewTripForm({ today }: { today: string }) {
  const [title, setTitle] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [headcount, setHeadcount] = useState(4);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function changeStart(value: string) {
    setStart(value);
    // 시작일을 종료일보다 뒤로 옮기면 종료일도 함께 옮김
    if (value && end && end < value) setEnd(value);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return setError("여행명을 적어 주세요.");
    setBusy(true);
    setError("");
    try {
      const trip = await callApi<{ id: string }>("POST", "/api/trips", {
        title,
        start_date: start,
        end_date: end,
        headcount,
      });
      // 뒤로 가기로 돌아와 같은 여행을 또 만들지 않도록 주소를 바꿔치기함
      window.location.replace(`/trips/${trip.id}/plan`);
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  }

  const label = "flex flex-col gap-1.5 text-[13px] font-medium text-sub";
  const stepper = buttonClass("outline", "w-[51px]");

  return (
    <form onSubmit={submit} className={`mt-8 flex flex-col gap-[26px] p-5 sm:p-8 ${panelClass}`}>
      <label className={label}>
        여행명
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
          maxLength={50}
          placeholder="예: 고등학교 친구 여행"
          className={inputClass}
        />
      </label>
      <div className="grid gap-[26px] sm:grid-cols-2 sm:gap-4">
        <label className={label}>
          시작일
          <input
            type="date"
            value={start}
            min={today}
            onChange={(event) => changeStart(event.target.value)}
            required
            className={inputClass}
          />
        </label>
        <label className={label}>
          종료일
          <input
            type="date"
            value={end}
            min={start || today}
            onChange={(event) => setEnd(event.target.value)}
            required
            className={inputClass}
          />
        </label>
      </div>
      <p className="flex justify-between rounded-[14px] bg-soft px-4 py-3 text-[15px] font-medium">
        <span className="text-sub">여행 기간</span>
        <span aria-live="polite">
          {start && end && end >= start ? formatNights(start, end) : "날짜를 고르면 계산해요"}
        </span>
      </p>
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium">인원</p>
          <p className="text-[13px] text-sub">나를 포함한 전체 인원</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            aria-label="인원 줄이기"
            disabled={headcount <= 1}
            onClick={() => setHeadcount(headcount - 1)}
            className={stepper}
          >
            −
          </button>
          <span aria-live="polite" className="min-w-10 text-center text-lg font-bold">
            {headcount}명
          </span>
          <button
            type="button"
            aria-label="인원 늘리기"
            disabled={headcount >= MAX_PEOPLE}
            onClick={() => setHeadcount(headcount + 1)}
            className={stepper}
          >
            +
          </button>
        </div>
      </div>
      <div className="hidden rounded-[14px] bg-soft p-[18px] sm:block">
        <p className="text-[15px] font-bold">만든 다음에는</p>
        <p className="mt-1 text-sm text-sub">
          계획 1단계로 이동해 구성원을 초대하고 내 출발지와 취향을 입력해요.
        </p>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex justify-end gap-3 sm:border-t sm:border-line sm:pt-[26px]">
        <Link href="/dashboard" className={buttonClass("outline", "max-sm:hidden")}>
          취소
        </Link>
        <button type="submit" disabled={busy} className={buttonClass("accent", "max-sm:w-full")}>
          {busy ? "만드는 중..." : "여행 만들고 구성원 초대하기"}
        </button>
      </div>
    </form>
  );
}
