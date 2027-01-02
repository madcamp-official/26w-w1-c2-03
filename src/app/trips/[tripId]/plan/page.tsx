import type { Metadata } from "next";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { Avatar, Badge, buttonClass, Loading, Notice } from "@/components/ui";
import { requireTrip } from "@/lib/api/auth";
import { ApiError, unwrap } from "@/lib/api/http";
import { loginPath } from "@/lib/call-api";
import { formatNights, formatPeriod } from "@/lib/format";
import { listMembers } from "@/lib/trips/members";
import { ConditionsForm, type Conditions } from "./conditions-form";
import { InviteLink } from "./invite-link";

export const metadata: Metadata = { title: "여행 계획 | 모여" };

type Props = PageProps<"/trips/[tripId]/plan">;
type Member = Conditions & { user_id: string; role: string; name: string; is_me: boolean };

const STEPS = ["구성원·조건", "여행지", "희망 장소", "숙소", "AI 일정", "경로·교통"];
const STATUS: Record<string, string> = {
  not_started: "미시작",
  in_progress: "진행 중",
  done: "완료",
  needs_review: "재검토 필요",
};

export default function PlanPage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Plan {...props} />
    </Suspense>
  );
}

async function Plan({ params, searchParams }: Props) {
  await io(); // 미리 만들어 두지 않고 요청이 올 때마다 새로 그림
  const { tripId } = await params;
  const path = `/trips/${tripId}/plan`;
  const justJoined = (await searchParams).joined === "1";

  let data: Awaited<ReturnType<typeof loadPlan>>;
  try {
    data = await loadPlan(tripId);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) redirect(loginPath(path));
    return (
      <>
        <SiteHeader next={path} />
        <Notice title="여행을 열 수 없어요">
          {error.status === 403
            ? "이 여행의 구성원만 볼 수 있어요. 초대받았다면 받은 링크를 먼저 열어 주세요."
            : error.message}
        </Notice>
      </>
    );
  }

  const { trip, steps, members } = data;
  const me = members.find((member) => member.is_me)!;
  const period = formatPeriod(trip.start_date, trip.end_date);

  if (justJoined) {
    const owner = members.find((member) => member.role === "owner");
    return (
      <>
        <SiteHeader next={path} />
        <main className="mx-auto flex w-full max-w-[680px] flex-col gap-6 px-5 py-6 sm:py-14">
          <div className="rounded-xl bg-accent-soft px-5 py-4">
            <p className="text-[15px] font-bold break-words">{trip.title}에 참여했어요</p>
            <p className="mt-0.5 text-sm text-sub">
              {period}
              {owner && ` · 여행장 ${owner.name}`}
            </p>
          </div>
          <div>
            <h1 className="text-2xl font-bold sm:text-[30px]">내 조건을 알려주세요</h1>
            <p className="mt-2 text-sub">이동시간 비교와 일정 추천에 쓰여요. 나중에 바꿀 수 있어요.</p>
          </div>
          <ConditionsForm tripId={tripId} saved={me} firstTime />
        </main>
      </>
    );
  }

  const waiting = trip.headcount - members.length;
  const columns = "md:grid md:grid-cols-[1.6fr_1fr_1.3fr_1fr_1.8fr] md:items-center md:gap-3";

  return (
    <>
      <SiteHeader next={path} />
      <div className="border-b border-line">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-5">
          <h1 className="text-xl font-bold break-words sm:text-2xl">{trip.title}</h1>
          <p className="mt-1 text-[15px] text-sub">
            {period} · {formatNights(trip.start_date, trip.end_date)} · 인원 {trip.headcount}명
          </p>
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-[1240px] flex-col gap-7 px-5 py-6 sm:py-10">
        <ol className="grid grid-cols-6 gap-1.5 md:gap-3">
          {STEPS.map((name, index) => {
            const current = index === 0;
            const status = steps.find(({ step }) => step === index + 1)?.status ?? "not_started";
            return (
              <li
                key={name}
                aria-current={current ? "step" : undefined}
                className={`border-t-4 pt-3 ${current ? "border-ink" : "border-line text-sub"}`}
              >
                <p className={`text-[15px] max-md:sr-only ${current ? "font-bold" : "font-medium"}`}>
                  {index + 1}. {name}
                </p>
                <p className="mt-1 text-[13px] font-medium max-md:sr-only">{STATUS[status]}</p>
              </li>
            );
          })}
        </ol>
        <p className="-mt-6 font-bold md:hidden">1단계 {STEPS[0]}</p>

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
              <ConditionsForm tripId={tripId} saved={me} />
            </section>
          </div>
        </div>

        <div className="flex justify-end border-t border-line pt-6">
          <button type="button" disabled className={buttonClass("accent", "max-sm:w-full")}>
            다음: 여행지 선정 (준비 중)
          </button>
        </div>
      </main>
    </>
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

async function loadPlan(tripId: string) {
  const { supabase, userId } = await requireTrip(tripId);
  const [trip, steps, members] = await Promise.all([
    supabase
      .from("trips")
      .select("title, start_date, end_date, headcount, invite_code")
      .eq("id", tripId)
      .single(),
    supabase.from("trip_steps").select("step, status").eq("trip_id", tripId),
    listMembers(supabase, tripId, userId),
  ]);
  return {
    trip: unwrap(trip),
    steps: unwrap(steps) as { step: number; status: string }[],
    members: members as unknown as Member[],
  };
}

// 초대 링크 앞부분. 지금 접속한 주소를 그대로 씀 (예: http://localhost:3000)
async function siteOrigin() {
  const head = await headers();
  const host = head.get("x-forwarded-host") ?? head.get("host");
  return `${head.get("x-forwarded-proto") ?? "http"}://${host}`;
}
