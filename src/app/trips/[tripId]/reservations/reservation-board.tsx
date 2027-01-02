"use client";

import { useState, type FormEvent } from "react";
import { Badge, buttonClass, Chip, Empty, ErrorText, inputClass, labelClass, PageTitle } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import type { ReservationStatus } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

type Row = {
  id: string;
  path: string; // 고칠 때 부르는 API 주소
  type: string;
  name: string;
  phone: string | null;
  link_url: string | null;
  reservation_status: ReservationStatus;
  reservation_note: string | null;
};

const STATUS: [ReservationStatus, string, "warn" | "accent" | "plain"][] = [
  ["needed", "예약 필요", "warn"],
  ["planned", "예약 예정", "plain"],
  ["done", "예약 완료", "accent"],
  ["not_needed", "예약 불필요", "plain"],
];

export function ReservationBoard({ rows, canEdit }: { rows: Row[]; canEdit: boolean }) {
  const [filter, setFilter] = useState<ReservationStatus | null>(null);
  const [open, setOpen] = useState("");
  const left = rows.filter(({ reservation_status: status }) => status === "needed" || status === "planned").length;
  const title = rows.length === 0 ? "예약" : left ? `예약할 곳이 ${left}개 남았어요` : "남은 예약이 없어요";
  const shown = rows.filter((row) => !filter || row.reservation_status === filter);

  return (
    <>
      <PageTitle title={title} sub="숙소와 장소의 예약 상태를 함께 확인해요." />
      {rows.length === 0 ? (
        <Empty>숙소나 장소를 담으면 여기에 나와요.</Empty>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Chip on={!filter} onClick={() => setFilter(null)}>
              전체 {rows.length}
            </Chip>
            {STATUS.map(([status, name]) => (
              <Chip key={status} on={filter === status} onClick={() => setFilter(status)}>
                {name} {rows.filter((row) => row.reservation_status === status).length}
              </Chip>
            ))}
          </div>
          {shown.length === 0 && <Empty>여기에 해당하는 예약이 없어요.</Empty>}
          <ul className="flex flex-col gap-3">
            {shown.map((row) => {
              const [, name, kind] = STATUS.find(([status]) => status === row.reservation_status)!;
              return (
                <li key={row.id} className="rounded-[20px] border border-line bg-panel backdrop-blur-xl p-4 sm:px-5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-sub">{row.type}</p>
                      <p className="font-bold break-words">{row.name}</p>
                    </div>
                    <Badge kind={kind}>{name}</Badge>
                    {canEdit && (
                      <button
                        type="button"
                        aria-expanded={open === row.id}
                        aria-label={`${row.name} 예약 정보 ${open === row.id ? "닫기" : "수정"}`}
                        onClick={() => setOpen(open === row.id ? "" : row.id)}
                        className={buttonClass("outline", "px-4")}
                      >
                        {open === row.id ? "닫기" : "수정"}
                      </button>
                    )}
                  </div>
                  {row.reservation_note && <p className="mt-2 text-sm break-words whitespace-pre-line">{row.reservation_note}</p>}
                  <div className="mt-2 flex flex-wrap gap-4 text-sm font-medium text-accent empty:hidden">
                    {row.phone && (
                      <a href={`tel:${row.phone.replace(/[^\d+]/g, "")}`} className="underline">
                        전화 {row.phone}
                      </a>
                    )}
                    {row.link_url && (
                      <a href={row.link_url} target="_blank" rel="noreferrer" className="underline">
                        예약 페이지 열기
                      </a>
                    )}
                  </div>
                  {open === row.id && <EditForm row={row} onSaved={() => setOpen("")} />}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

function EditForm({ row, onSaved }: { row: Row; onSaved: () => void }) {
  const { run, busy, error } = useAction();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const ok = await run(() =>
      callApi("PATCH", row.path, {
        reservation_status: data.get("status"),
        reservation_note: String(data.get("note")).trim() || null,
        link_url: String(data.get("link")).trim() || null,
      }),
    );
    if (ok) onSaved();
  }

  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
      <label className={labelClass}>
        예약 상태
        <select name="status" defaultValue={row.reservation_status} className={inputClass}>
          {STATUS.map(([status, name]) => (
            <option key={status} value={status}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        예약 페이지 링크
        <input name="link" type="url" placeholder="https://" defaultValue={row.link_url ?? ""} className={inputClass} />
      </label>
      <label className={`${labelClass} sm:col-span-2`}>
        메모 (예약 번호, 날짜, 예약한 사람 등)
        <textarea
          name="note"
          rows={3}
          maxLength={1000}
          defaultValue={row.reservation_note ?? ""}
          className={`${inputClass} py-3`}
        />
      </label>
      <div className="empty:hidden sm:col-span-2">
        <ErrorText>{error}</ErrorText>
      </div>
      <button type="submit" disabled={busy} className={buttonClass("accent", "sm:col-span-2")}>
        {busy ? "저장하는 중..." : "저장"}
      </button>
    </form>
  );
}
