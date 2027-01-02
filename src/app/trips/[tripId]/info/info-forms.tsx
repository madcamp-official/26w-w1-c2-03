"use client";

import { useState, type FormEvent } from "react";
import { buttonClass, Card, ErrorText, inputClass, labelClass } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import type { Trip } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

export function BasicsForm({ trip }: { trip: Trip }) {
  const { run, busy, error } = useAction();
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const changes = {
      title: String(data.get("title")).trim(),
      start_date: String(data.get("start_date")),
      end_date: String(data.get("end_date")),
      headcount: Number(data.get("headcount")),
    };
    const ok = await run(async () => {
      if (!changes.title) throw new Error("여행명을 적어 주세요.");
      if (!changes.start_date || !changes.end_date) throw new Error("날짜를 골라 주세요.");
      if (changes.end_date < changes.start_date) throw new Error("돌아오는 날은 출발하는 날과 같거나 뒤여야 해요.");
      await callApi("PATCH", `/api/trips/${trip.id}`, changes);
    });
    setDone(ok);
  }

  return (
    <form onSubmit={submit} onChange={() => setDone(false)} className="grid grid-cols-2 gap-3">
      <label className={`${labelClass} col-span-2`}>
        여행명
        <input name="title" defaultValue={trip.title} maxLength={50} className={inputClass} />
      </label>
      <label className={labelClass}>
        출발하는 날
        <input name="start_date" type="date" defaultValue={trip.start_date} className={inputClass} />
      </label>
      <label className={labelClass}>
        돌아오는 날
        <input name="end_date" type="date" defaultValue={trip.end_date} className={inputClass} />
      </label>
      <label className={`${labelClass} col-span-2`}>
        인원
        <input name="headcount" type="number" min={1} max={30} required defaultValue={trip.headcount} className={inputClass} />
      </label>
      <div className="col-span-2 empty:hidden">
        <ErrorText>{error}</ErrorText>
      </div>
      <button type="submit" disabled={busy} className={buttonClass("accent", "col-span-2")}>
        {busy ? "저장하는 중..." : "기본 정보 저장"}
      </button>
      <p role="status" className="col-span-2 text-[13px] break-keep text-sub">
        {done ? (
          <span className="text-accent">저장했어요.</span>
        ) : (
          "날짜나 인원을 바꾸면 숙소부터 뒤 단계를 다시 확인해야 해요."
        )}
      </p>
    </form>
  );
}

export function LeaveOrDelete({
  tripId,
  title,
  userId,
  isOwner,
}: {
  tripId: string;
  title: string;
  userId: string;
  isOwner: boolean;
}) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    setBusy(true);
    setError("");
    try {
      await callApi("DELETE", isOwner ? `/api/trips/${tripId}` : `/api/trips/${tripId}/members/${userId}`);
      window.location.replace("/dashboard");
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  }

  return (
    <Card title={isOwner ? "여행 삭제" : "여행에서 나가기"}>
      <p className="text-sm break-keep text-sub">
        {isOwner
          ? "모든 구성원의 투표, 장소, 일정이 함께 지워지고 되돌릴 수 없어요. 지우려면 여행명을 똑같이 적어 주세요."
          : "내 투표와 선택이 지워져요. 다시 들어오려면 초대 링크가 필요해요."}
      </p>
      {isOwner && (
        <input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          aria-label="여행명 확인"
          placeholder={title}
          className={inputClass}
        />
      )}
      <ErrorText>{error}</ErrorText>
      <button
        type="button"
        disabled={busy || (isOwner && typed.trim() !== title)}
        onClick={() => {
          if (isOwner || window.confirm("이 여행에서 나갈까요?")) go();
        }}
        className={buttonClass("outline", "text-warn")}
      >
        {isOwner ? "이 여행 삭제" : "여행에서 나가기"}
      </button>
    </Card>
  );
}
