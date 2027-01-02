import type { Metadata } from "next";
import Link from "next/link";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { Badge, buttonClass, Card, PageTitle } from "@/components/ui";
import { siteOrigin } from "@/lib/site-origin";
import { InviteLink } from "../plan/invite-link";
import { MemberList } from "./member-list";

export const metadata: Metadata = { title: "구성원 관리 | 모여" };

const PERMISSIONS = [
  ["투표하고 가고 싶은 곳 고르기", true, true, true],
  ["후보, 장소, 숙소 추가와 삭제", true, true, false],
  ["여행지, 숙소, 일정 확정과 수정", true, true, false],
  ["권한 변경, 내보내기, 여행 삭제", true, false, false],
] as const;

export default function MembersPage(props: PageProps<"/trips/[tripId]/members">) {
  return (
    <TripScreen page={props} tab="/info" path="/members">
      {(context) => <Members {...context} />}
    </TripScreen>
  );
}

async function Members({ trip, members, me, base }: TripContext) {
  return (
    <>
      <PageTitle
        title={
          members.length >= trip.headcount ? "모두 모였어요" : `${trip.headcount - members.length}명만 더 오면 돼요`
        }
        sub="초대 링크를 보내고 각자의 역할을 정해요."
      >
        <Link href={`${base}/info`} className={buttonClass("glass")}>
          여행 정보로 돌아가기
        </Link>
      </PageTitle>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <Card
          title="구성원"
          side={
            <Badge>
              {trip.headcount}명 중 {members.length}명 참여
            </Badge>
          }
        >
          <MemberList
            tripId={trip.id}
            isOwner={me.role === "owner"}
            members={members.map(({ user_id, name, role, is_me, departure_place }) => ({
              user_id, name, role, is_me, departure_place,
            }))}
          />
        </Card>
        <Card title="초대 링크">
          {members.length >= trip.headcount ? (
            <p className="text-sm break-keep text-sub">
              인원이 모두 찼어요. 더 초대하려면 여행 정보에서 인원을 늘려 주세요.
            </p>
          ) : (
            <p className="text-sm text-sub">{trip.headcount - members.length}명 더 들어올 수 있어요.</p>
          )}
          <InviteLink title={trip.title} url={`${await siteOrigin()}/invite/${trip.invite_code}`} />
        </Card>
      </div>
      <Card title="권한별로 할 수 있는 일">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[460px] text-center text-sm">
            <thead className="text-sub">
              <tr className="border-b border-line">
                <th scope="col" className="py-2.5 text-left font-medium">
                  할 일
                </th>
                <th scope="col" className="font-medium">
                  여행장
                </th>
                <th scope="col" className="font-medium">
                  함께 편집
                </th>
                <th scope="col" className="font-medium">
                  투표·보기만
                </th>
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map(([name, ...allowed]) => (
                <tr key={name} className="border-b border-line">
                  <th scope="row" className="py-2.5 text-left font-medium">
                    {name}
                  </th>
                  {allowed.map((yes, index) => (
                    <td key={index} className={yes ? "font-bold text-accent" : "text-sub"}>
                      {yes ? "가능" : "불가"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
