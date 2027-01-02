"use client";

import type { FormEvent } from "react";
import { buttonClass, ErrorText, inputClass, labelClass } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import type { Itinerary } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

const FIELDS = [
  ["cost_transport", "교통"],
  ["cost_stay", "숙소"],
  ["cost_food", "식사"],
  ["cost_activity", "활동"],
] as const;

export function BudgetForm({ tripId, plan, headcount }: { tripId: string; plan: Itinerary; headcount: number }) {
  const { run, busy, error } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    run(() =>
      callApi(
        "PATCH",
        `/api/trips/${tripId}/budget`,
        Object.fromEntries(FIELDS.map(([field]) => [field, Number(data.get(field))])),
      ),
    );
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-3">
      <p className="col-span-2 text-sm text-sub">{headcount}명 전체 금액을 원 단위로 적어 주세요.</p>
      {FIELDS.map(([field, name]) => (
        <label key={field} className={labelClass}>
          {name}
          <input
            name={field}
            type="number"
            min={0}
            max={100000000}
            inputMode="numeric"
            defaultValue={plan[field]}
            className={inputClass}
          />
        </label>
      ))}
      <div className="col-span-2 empty:hidden">
        <ErrorText>{error}</ErrorText>
      </div>
      <button type="submit" disabled={busy} className={buttonClass("accent", "col-span-2")}>
        {busy ? "저장하는 중..." : "금액 저장"}
      </button>
    </form>
  );
}
