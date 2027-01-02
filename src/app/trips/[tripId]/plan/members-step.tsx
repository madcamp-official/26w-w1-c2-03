import { Avatar, Badge, Card, panelClass, SectionTitle } from "@/components/ui";
import type { TripContext } from "@/components/trip-screen";
import { siteOrigin } from "@/lib/site-origin";
import type { Member } from "@/lib/trips/types";
import { ConditionsForm, type Conditions } from "./conditions-form";
import { InviteLink } from "./invite-link";

// 계획 1단계: 구성원 초대와 각자의 조건
export async function MembersStep({ trip, members, me }: TripContext) {
  const waiting = trip.headcount - members.length;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_400px]">
      <section className="flex min-w-0 flex-col gap-4">
        <SectionTitle
          side={
            <span className="shrink-0 text-sm text-sub">
              {trip.headcount}명 중 {members.length}명
            </span>
          }
        >
          {members.length}명이 모였어요
        </SectionTitle>
        <ul className={`px-4 sm:px-5 ${panelClass}`}>
          {members.map((member) => (
            <MemberRow key={member.user_id} member={member} />
          ))}
        </ul>
        {waiting > 0 && (
          <p className="rounded-[16px] border border-warn/40 bg-panel backdrop-blur-xl text-warn px-4 py-3 text-sm font-medium">
            아직 {waiting}명이 참여하지 않았어요. 링크를 보내 초대해 주세요.
          </p>
        )}
      </section>

      <div className="flex min-w-0 flex-col gap-5">
        <Card title="나는 어디서 출발하나요?" side={hasConditions(me) && <Badge>입력 완료</Badge>}>
          <ConditionsForm tripId={trip.id} saved={me} />
        </Card>
        <Card title="링크를 보내면 바로 참여해요">
          <InviteLink title={trip.title} url={`${await siteOrigin()}/invite/${trip.invite_code}`} />
        </Card>
      </div>
    </div>
  );
}

function MemberRow({ member }: { member: Member }) {
  const filled = hasConditions(member);
  const mode =
    member.preferred_mode === "car" ? "자가용" : member.preferred_mode === "transit" ? "대중교통" : "이동수단 상관없음";
  const conditions = [member.departure_place ?? "출발지 입력 전", mode, ...member.preferences].join(", ");
  return (
    <li className="flex items-center gap-3.5 border-t border-line py-4 first:border-0">
      <Avatar name={member.name} />
      <div className="min-w-0 flex-1">
        <p className="font-bold break-words">
          {member.name}
          {member.is_me && " (나)"}
        </p>
        <p className="text-sm break-words text-sub">{filled ? conditions : "조건을 아직 안 적었어요"}</p>
      </div>
      {member.role === "owner" ? (
        <Badge kind="ink">여행장</Badge>
      ) : filled ? (
        <Badge>참여</Badge>
      ) : (
        <Badge kind="warn">입력 전</Badge>
      )}
    </li>
  );
}

// 이동수단은 "상관없음"도 DB에 빈 값으로 저장되므로, 셋 중 하나라도 있으면 입력한 것으로 봄
const hasConditions = (member: Conditions) =>
  Boolean(member.departure_place || member.preferred_mode || member.preferences.length);
