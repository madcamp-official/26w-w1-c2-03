"use client";

import { useState, type FormEvent } from "react";
import { callApi } from "@/lib/call-api";
import { koreaDateTime } from "@/lib/format";
import type { Trip } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";
import { buttonClass, ErrorText, inputClass, labelClass } from "./ui";

// 집합 장소와 시각. 경로 단계와 여행 정보에서 함께 씀
export function MeetingForm({ trip, onSaved }: { trip: Trip; onSaved?: () => void }) {
  const { run, busy, error } = useAction();
  const [done, setDone] = useState(false);
  const [date, time] = trip.meeting_at ? koreaDateTime(trip.meeting_at) : [trip.start_date, ""];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name)).trim();
    const place = text("place") || null;
    const ok = await run(() =>
      callApi("PATCH", `/api/trips/${trip.id}`, {
        // 장소를 보내면 저장된 좌표가 지워지므로 바뀌었을 때만 보냄
        ...(place !== trip.meeting_place && { meeting_place: place }),
        meeting_at: text("date") && text("time") ? `${text("date")}T${text("time")}:00+09:00` : null,
      }),
    );
    setDone(ok);
    if (ok) onSaved?.();
  }

  return (
    <form onSubmit={submit} onChange={() => setDone(false)} className="grid grid-cols-2 gap-3">
      <label className={`${labelClass} col-span-2`}>
        집합 장소
        <input
          name="place"
          defaultValue={trip.meeting_place ?? ""}
          maxLength={100}
          placeholder="예: 강릉역"
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        날짜
        <input name="date" type="date" defaultValue={date} className={inputClass} />
      </label>
      <label className={labelClass}>
        시각
        <input name="time" type="time" defaultValue={time} className={inputClass} />
      </label>
      <div className="col-span-2 empty:hidden">
        <ErrorText>{error}</ErrorText>
      </div>
      <button type="submit" disabled={busy} className={buttonClass("accent", "col-span-2")}>
        {busy ? "저장하는 중..." : "집합 정보 저장"}
      </button>
      <p role="status" className="col-span-2 text-sm text-accent empty:hidden">
        {done && "저장했어요."}
      </p>
    </form>
  );
}
