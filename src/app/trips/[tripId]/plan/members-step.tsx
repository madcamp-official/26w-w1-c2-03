import { Avatar, Badge } from "@/components/ui";
import type { TripContext } from "@/components/trip-screen";
import { siteOrigin } from "@/lib/site-origin";
import type { Member } from "@/lib/trips/types";
import { ConditionsForm, type Conditions } from "./conditions-form";
import { InviteLink } from "./invite-link";

// 계획 1단계: 구성원 초대와 각자의 조건
export async function MembersStep({ trip, members, me }: TripContext) {
  const waiting = trip.headcount - members.length;
  const columns = "md:grid md:grid-cols-[1.6fr_1fr_1.3fr_1fr_1.8fr] md:items-center md:gap-3";
  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_400px] xl:items-start">
      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">구성원</h2>
          <Badge>
            {trip.headcount}명 중 {members.length}명 참여
          </Badge>
        </div>
        <div>
          <div
            aria-hidden
            className={`hidden border-b border-line py-[11px] text-sm font-medium text-sub ${columns}`}
          >
            <span>구성원</span>
            <span>상태</span>
            <span>출발지</span>
            <span>이동수단</span>
            <span>여행 취향</span>
          </div>
          <ul className="flex flex-col gap-3 md:gap-0">
            {members.map((member) => (
              <MemberRow key={member.user_id} member={member} columns={columns} />
            ))}
          </ul>
        </div>
        {waiting > 0 && (
          <p className="rounded-[10px] bg-warn-soft px-4 py-3 text-sm font-medium">
            아직 {waiting}명이 참여하지 않았어요. 링크를 보내 초대해 주세요.
          </p>
        )}
      </section>

      <div className="flex min-w-0 flex-col gap-5">
        <section className="flex flex-col gap-3 rounded-xl border border-line p-5">
          <h2 className="text-xl font-bold">구성원 초대</h2>
          <InviteLink title={trip.title} url={`${await siteOrigin()}/invite/${trip.invite_code}`} />
        </section>
        <section className="flex flex-col gap-4 rounded-xl border border-line p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">내 조건</h2>
            {hasConditions(me) && <Badge>입력 완료</Badge>}
          </div>
          <ConditionsForm tripId={trip.id} saved={me} />
        </section>
      </div>
    </div>
  );
}

function MemberRow({ member, columns }: { member: Member; columns: string }) {
  const filled = hasConditions(member);
  const place = member.departure_place ?? "입력 전";
  const mode = !filled
    ? "입력 전"
    : member.preferred_mode === "car"
      ? "자가용"
      : member.preferred_mode === "transit"
        ? "대중교통"
        : "상관없음";
  const likes = member.preferences.join(", ") || "입력 전";
  const cell = "hidden min-w-0 text-sm break-words md:block";
  return (
    <li
      className={`flex items-center justify-between gap-3 rounded-xl border border-line p-3.5 md:rounded-none md:border-0 md:border-b md:px-0 md:py-[11px] ${columns}`}
    >
      <div className="flex min-w-0 items-center gap-2.5 md:gap-1.5">
        <Avatar name={member.name} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold">
            {member.name}
            {member.is_me && " (나)"}
          </p>
          <p className="text-[13px] break-words text-sub md:hidden">
            {filled ? `${place} · ${mode} · ${likes}` : "조건 입력 전"}
          </p>
        </div>
      </div>
      <div className="shrink-0">
        {member.role === "owner" ? <Badge kind="ink">여행장</Badge> : <Badge>참여</Badge>}
      </div>
      <p className={cell}>{place}</p>
      <p className={cell}>{mode}</p>
      <p className={cell}>{likes}</p>
    </li>
  );
}

// 이동수단은 "상관없음"도 DB에 빈 값으로 저장되므로, 셋 중 하나라도 있으면 입력한 것으로 봄
const hasConditions = (member: Conditions) =>
  Boolean(member.departure_place || member.preferred_mode || member.preferences.length);
