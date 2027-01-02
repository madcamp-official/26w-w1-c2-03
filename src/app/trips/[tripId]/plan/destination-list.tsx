import { useState } from "react";
import { Badge, buttonClass } from "@/components/ui";

export type DestinationCandidate = {
  id: string;
  name: string;
  description: string | null;
  voters: { name: string; is_me: boolean }[];
  average_km: number | null;
  max_km: number | null;
};

type Props = {
  candidates: DestinationCandidate[];
  selectedId: string | null;
  memberCount: number;
  canEdit: boolean;
  busy: boolean;
  onVote: (candidate: DestinationCandidate) => void;
  onConfirm: (candidate: DestinationCandidate) => void;
  onRemove: (candidate: DestinationCandidate) => void;
};

export function DestinationList({
  candidates,
  selectedId,
  memberCount,
  canEdit,
  busy,
  onVote,
  onConfirm,
  onRemove,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const most = Math.max(0, ...candidates.map((candidate) => candidate.voters.length));
  const leaders = candidates.filter((candidate) => most > 0 && candidate.voters.length === most);

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
      {candidates.map((candidate) => {
        const mine = candidate.voters.some((voter) => voter.is_me);
        const chosen = candidate.id === selectedId;
        const expanded = expandedId === candidate.id;
        const count = candidate.voters.length;
        const percent = memberCount > 0 ? Math.min(100, (count / memberCount) * 100) : 0;
        const detailsId = `destination-details-${candidate.id}`;
        const hasDistance = candidate.average_km !== null && candidate.max_km !== null;
        const hasActions = canEdit && !chosen;
        return (
          <li key={candidate.id} className={chosen ? "bg-accent-soft/60" : "bg-white"}>
            <div className="flex items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h3 className="min-w-0 text-base font-bold wrap-break-word">{candidate.name}</h3>
                  {chosen && <Badge>확정</Badge>}
                  {!chosen && leaders.includes(candidate) && (
                    <Badge>{leaders.length > 1 ? "공동 1위" : "1위"}</Badge>
                  )}
                </div>
                {candidate.description && <p className="mt-0.5 truncate text-sm text-sub">{candidate.description}</p>}
              </div>
              <div className="flex w-12 shrink-0 flex-col items-end gap-1.5 sm:w-20">
                <p className="text-sm font-bold tabular-nums">{count}표</p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-fill" aria-hidden>
                  <div className="h-full rounded-full bg-accent" style={{ width: `${percent}%` }} />
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                aria-pressed={mine}
                aria-label={`${candidate.name} ${mine ? "투표 취소" : "투표하기"}`}
                onClick={() => onVote(candidate)}
                className={`min-h-11 shrink-0 cursor-pointer rounded-lg border px-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${
                  mine ? "border-accent bg-accent text-white" : "border-line bg-white text-ink"
                }`}
              >
                {mine ? "취소" : "투표"}
              </button>
              <button
                type="button"
                aria-label={`${candidate.name} 상세 정보 ${expanded ? "닫기" : "보기"}`}
                aria-expanded={expanded}
                aria-controls={detailsId}
                onClick={() => setExpandedId(expanded ? null : candidate.id)}
                className="flex min-h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-lg font-bold text-sub hover:bg-fill"
              >
                <span aria-hidden>{expanded ? "−" : "⋯"}</span>
              </button>
            </div>
            <div id={detailsId} hidden={!expanded}>
              <div className="mx-3 flex flex-col gap-2 border-t border-line py-3 sm:mx-4">
                {candidate.description && <p className="text-sm break-words text-sub">{candidate.description}</p>}
                {hasDistance && (
                  <p className="text-sm text-sub">
                    출발지에서 평균 {candidate.average_km}km · 가장 먼 사람 {candidate.max_km}km (직선거리)
                  </p>
                )}
                <p className="text-sm text-sub">
                  {count > 0
                    ? `투표한 사람: ${candidate.voters.map((voter) => (voter.is_me ? "나" : voter.name)).join(", ")}`
                    : "아직 투표한 사람이 없어요."}
                </p>
                {hasActions && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onConfirm(candidate)}
                      className={buttonClass("accent")}
                    >
                      이곳으로 확정
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRemove(candidate)}
                      className="min-h-11 cursor-pointer text-sm text-sub underline disabled:opacity-50"
                    >
                      후보에서 빼기
                    </button>
                  </div>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
