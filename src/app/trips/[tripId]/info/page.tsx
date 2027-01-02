import type { Metadata } from "next";
import Link from "next/link";
import { MeetingForm } from "@/components/meeting-form";
import { TripScreen, type TripContext } from "@/components/trip-screen";
import { Avatar, Badge, buttonClass, Card, Facts } from "@/components/ui";
import { unwrap } from "@/lib/api/http";
import { formatMeeting, formatNights, formatPeriod, formatWon, mapLink } from "@/lib/format";
import { loadPlaces, loadStays } from "@/lib/trips/load";
import { CATEGORY, ROLE } from "@/lib/trips/types";
import { BasicsForm, LeaveOrDelete } from "./info-forms";

export const metadata: Metadata = { title: "여행 정보 | 모여" };

export default function InfoPage(props: PageProps<"/trips/[tripId]/info">) {
  return (
    <TripScreen page={props} tab="/info">
      {(context) => <Info {...context} />}
    </TripScreen>
  );
}

async function Info({ supabase, trip, members, me, base, canEdit }: TripContext) {
  const [destination, places, stays] = await Promise.all([
    trip.destination_id
      ? supabase.from("destinations").select("name").eq("id", trip.destination_id).maybeSingle()
      : { data: null, error: null },
    loadPlaces(supabase, trip),
    loadStays(supabase, trip),
  ]);
  const place = unwrap(destination) as { name: string } | null;
  const stay = stays.find(({ id }) => id === trip.accommodation_id);
  const mode = trip.transport_mode && { transit: "대중교통", car: "자동차", mixed: "섞어서" }[trip.transport_mode];
  const link = (href: string, text: string) => (
    <Link href={href} className="shrink-0 text-sm font-medium text-accent underline">
      {text}
    </Link>
  );

  return (
    <>
      <h1 className="text-2xl font-bold sm:text-[28px]">여행 정보</h1>
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <Card title="기본 정보">
          {canEdit ? (
            <BasicsForm trip={trip} />
          ) : (
            <Facts
              rows={[
                ["여행명", trip.title],
                ["날짜", `${formatPeriod(trip.start_date, trip.end_date)} · ${formatNights(trip.start_date, trip.end_date)}`],
                ["인원", `${trip.headcount}명`],
              ]}
            />
          )}
        </Card>
        <Card title="구성원" side={link(`${base}/members`, "구성원 관리")}>
          <ul className="flex flex-col gap-3">
            {members.map((member) => (
              <li key={member.user_id} className="flex items-center gap-2.5">
                <Avatar name={member.name} />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {member.name}
                  {member.is_me && " (나)"}
                </span>
                <Badge kind={member.role === "owner" ? "ink" : "plain"}>{ROLE[member.role]}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="집합">
          {canEdit ? (
            <MeetingForm trip={trip} />
          ) : (
            <Facts
              rows={[
                ["장소", trip.meeting_place ?? "미정"],
                ["시각", trip.meeting_at ? formatMeeting(trip.meeting_at) : "미정"],
              ]}
            />
          )}
          <div className="border-t border-line pt-3">
            <Facts rows={[["이동수단", mode ?? "미정"]]} />
          </div>
          {link(`${base}/plan?step=6`, "가는 방법 비교하기")}
        </Card>
        <Card title="숙소" side={link(`${base}/plan?step=4`, stay ? "숙소 바꾸기" : "숙소 정하기")}>
          {stay ? (
            <>
              <Facts
                rows={[
                  ["이름", stay.name],
                  ["주소", stay.address ?? "모름"],
                  ["전화", stay.phone ?? "모름"],
                  ["체크인", stay.check_in?.slice(0, 5) ?? "입력 전"],
                  ["체크아웃", stay.check_out?.slice(0, 5) ?? "입력 전"],
                  ["전체 가격", stay.total_price === null ? "입력 전" : formatWon(stay.total_price)],
                ]}
              />
              <a href={mapLink(stay.address ?? stay.name)} target="_blank" rel="noreferrer" className={buttonClass("outline")}>
                네이버 지도에서 보기
              </a>
            </>
          ) : (
            <p className="text-sub">아직 정하지 않았어요.</p>
          )}
        </Card>
        <Card title={place ? `${place.name}에서 담은 장소` : "담은 장소"} side={link(`${base}/plan?step=3`, "장소 보기")}>
          {places.length === 0 && <p className="text-sub">아직 담은 장소가 없어요.</p>}
          <ul className="flex flex-col gap-2">
            {places.map((spot) => (
              <li key={spot.id} className="flex justify-between gap-3">
                <span className="min-w-0 break-words">{spot.name}</span>
                <span className="shrink-0 text-sm text-sub">{CATEGORY[spot.category]}</span>
              </li>
            ))}
          </ul>
        </Card>
        <LeaveOrDelete tripId={trip.id} title={trip.title} userId={me.user_id} isOwner={me.role === "owner"} />
      </div>
    </>
  );
}
