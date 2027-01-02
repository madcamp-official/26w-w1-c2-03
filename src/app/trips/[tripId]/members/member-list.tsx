"use client";

import { Avatar, Badge, ErrorText } from "@/components/ui";
import { callApi } from "@/lib/call-api";
import { ROLE, type Member } from "@/lib/trips/types";
import { useAction } from "@/lib/use-action";

export function MemberList({
  tripId,
  members,
  isOwner,
}: {
  tripId: string;
  members: Pick<Member, "user_id" | "name" | "role" | "is_me" | "departure_place">[];
  isOwner: boolean;
}) {
  const { run, busy, error } = useAction();
  const path = (userId: string) => `/api/trips/${tripId}/members/${userId}`;
  return (
    <>
      <ErrorText>{error}</ErrorText>
      <ul className="flex flex-col">
        {members.map((member) => (
          <li key={member.user_id} className="flex flex-wrap items-center gap-3 border-t border-line py-3.5 first:border-0">
            <Avatar name={member.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">
                {member.name}
                {member.is_me && " (나)"}
              </p>
              <p className="truncate text-[13px] text-sub">{member.departure_place ?? "출발지 입력 전"}</p>
            </div>
            {isOwner && member.role !== "owner" ? (
              <div className="flex items-center gap-3">
                <select
                  value={member.role}
                  disabled={busy}
                  aria-label={`${member.name} 권한`}
                  onChange={(event) => run(() => callApi("PATCH", path(member.user_id), { role: event.target.value }))}
                  className="min-h-11 rounded-full border border-line bg-field px-4 text-base sm:text-sm"
                >
                  <option value="editor">{ROLE.editor}</option>
                  <option value="viewer">{ROLE.viewer}</option>
                </select>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm(`${member.name}님을 여행에서 내보낼까요? 투표와 선택도 지워져요.`)) return;
                    run(() => callApi("DELETE", path(member.user_id)));
                  }}
                  className="cursor-pointer text-sm text-sub underline"
                >
                  내보내기
                </button>
              </div>
            ) : (
              <Badge kind={member.role === "owner" ? "ink" : "plain"}>{ROLE[member.role]}</Badge>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
