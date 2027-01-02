"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { buttonClass, ErrorText } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { STEP_NAMES, type StepStatus } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

// 계획 화면 아래의 이전·다음 버튼. 다음을 누르면 지금 단계를 완료로 바꿈
export function StepButtons({
  tripId,
  step,
  nextStatus,
  canEdit,
  blocked,
}: {
  tripId: string;
  step: number;
  nextStatus?: StepStatus;
  canEdit: boolean;
  blocked: string;
}) {
  const router = useRouter();
  const { run, busy, error } = useAction();
  const base = `/trips/${tripId}`;
  const next = step === 6 ? `${base}/timeline` : `${base}/plan?step=${step + 1}`;
  const label = step === 6 ? "계획 완료하고 타임라인 보기" : `다음: ${STEP_NAMES[step]}`;

  async function finish() {
    const ok = await run(async () => {
      const setStep = (number: number, status: StepStatus) =>
        callApi("PATCH", `/api/trips/${tripId}/steps/${number}`, { status });
      await setStep(step, "done");
      if (nextStatus === "not_started") await setStep(step + 1, "in_progress");
    });
    if (ok) router.push(next);
  }

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-6">
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {step > 1 ? (
          <Link href={`${base}/plan?step=${step - 1}`} className={buttonClass("outline")}>
            이전: {STEP_NAMES[step - 2]}
          </Link>
        ) : (
          <span />
        )}
        {canEdit ? (
          <button
            type="button"
            onClick={finish}
            disabled={busy || blocked !== ""}
            className={buttonClass("accent")}
          >
            {busy ? "저장하는 중..." : label}
          </button>
        ) : (
          <Link href={next} className={buttonClass("accent")}>
            {step === 6 ? "타임라인 보기" : label}
          </Link>
        )}
      </div>
      {canEdit && blocked && <p className="text-sm text-sub sm:text-right">{blocked}</p>}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
