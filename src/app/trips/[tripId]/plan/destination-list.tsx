import { useState } from "react";
import { Badge, buttonClass } from "@/components/ui";
import { Icon } from "@/components/icons";
import { initialOf } from "@/lib/format";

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
  onLook: (name: string) => void; // 지도에서도 그 지역을 보여줌
};

// 메신저의 투표처럼, 한 줄을 누르면 바로 투표되는 목록
export function DestinationList({
  candidates,
  selectedId,
  memberCount,
  canEdit,
  busy,
  onVote,
  onConfirm,
  onRemove,
  onLook,
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <ul className="divide-y divide-line">
      {candidates.map((candidate) => {
        const mine = candidate.voters.some((voter) => voter.is_me);
        const chosen = candidate.id === selectedId;
        const expanded = expandedId === candidate.id;
        const count = candidate.voters.length;
        const percent = memberCount > 0 ? Math.min(100, (count / memberCount) * 100) : 0;
        const detailsId = `destination-details-${candidate.id}`;
        return (
          <li key={candidate.id} className="py-4 first:pt-1 last:pb-1">
            <div className="flex items-start gap-1">
              <button
                type="button"
                disabled={busy}
                aria-pressed={mine}
                aria-label={`${candidate.name} ${count}표, ${mine ? "투표 취소" : "투표하기"}`}
                onClick={() => {
                  onLook(candidate.name);
                  onVote(candidate);
                }}
                className="flex min-w-0 flex-1 cursor-pointer gap-3 rounded-xl text-left disabled:cursor-wait"
              >
                <span
                  aria-hidden
                  className={`mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                    mine ? "border-white bg-white text-deep" : "border-white/70"
                  }`}
                >
                  {mine && <Icon name="check" className="size-4 stroke-[2.6]" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="flex min-w-0 flex-wrap items-center gap-2 text-lg font-bold">
                      {candidate.name}
                      {chosen && <Badge kind="ink">확정</Badge>}
                    </span>
                    <span className={`shrink-0 text-2xl font-bold tabular-nums ${count ? "" : "text-sub"}`}>{count}표</span>
                  </span>
                  <span aria-hidden className="mt-1.5 block h-2 overflow-hidden rounded-full bg-fill">
                    <span
                      className="block h-full rounded-full bg-white transition-[width] duration-300"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-sub">
                    {candidate.voters.map((voter, index) => (
                      <span
                        key={index}
                        title={voter.is_me ? "나" : voter.name}
                        className={`flex size-7 items-center justify-center rounded-full border text-[11px] font-semibold text-ink ${
                          voter.is_me ? "border-white bg-fill" : "border-line bg-fill"
                        }`}
                      >
                        {initialOf(voter.name)}
                      </span>
                    ))}
                    {count === 0 && "아직 표가 없어요"}
                    {candidate.average_km !== null && <span>평균 {candidate.average_km}km</span>}
                  </span>
                </span>
              </button>
              <button
                type="button"
                aria-label={`${candidate.name} 상세 정보 ${expanded ? "닫기" : "보기"}`}
                aria-expanded={expanded}
                aria-controls={detailsId}
                onClick={() => setExpandedId(expanded ? null : candidate.id)}
                className="-mr-2 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-lg font-bold text-sub hover:bg-white/15"
              >
                <span aria-hidden>{expanded ? "−" : "⋯"}</span>
              </button>
            </div>
            <div id={detailsId} hidden={!expanded}>
              <div className="mt-3 flex flex-col gap-2 rounded-[14px] bg-soft p-4 text-sm text-sub">
                {candidate.description && <p className="break-words">{candidate.description}</p>}
                {candidate.average_km !== null && (
                  <p>
                    출발지에서 평균 {candidate.average_km}km, 가장 먼 사람 {candidate.max_km}km (직선거리)
                  </p>
                )}
                <p>
                  {count > 0
                    ? `투표한 사람: ${candidate.voters.map((voter) => (voter.is_me ? "나" : voter.name)).join(", ")}`
                    : "아직 투표한 사람이 없어요."}
                </p>
                {canEdit && !chosen && (
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" disabled={busy} onClick={() => onConfirm(candidate)} className={buttonClass("glass", "min-h-10 text-sm")}>
                      이곳으로 확정
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onRemove(candidate)}
                      className="min-h-10 cursor-pointer underline disabled:opacity-50"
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
