import type { Metadata } from "next";
import { io } from "next/cache";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { Backdrop } from "@/components/backdrop";
import { SiteHeader } from "@/components/site-header";
import { Avatar, buttonClass, Loading, Notice, PageTitle, panelClass } from "@/components/ui";
import { getSupabase } from "@/lib/api/auth";
import { ApiError, unwrap } from "@/lib/api/http";
import { limitCalls } from "@/lib/api/limit";
import { loginPath } from "@/lib/call-api";
import { formatNights, formatPeriod } from "@/lib/format";
import { getPageUser } from "@/lib/page-user";
import { JoinButton } from "./join-button";

export const metadata: Metadata = {
  title: "여행 초대가 도착했어요 | 모여",
  description: "초대를 확인하고 함께 여행을 계획해요.",
};

type Invite = {
  title: string;
  start_date: string;
  end_date: string;
  headcount: number;
  member_count: number;
  inviter_name: string | null;
};

export default function InvitePage({ params }: PageProps<"/invite/[code]">) {
  return (
    <Suspense fallback={<Loading />}>
      <InviteView params={params} />
    </Suspense>
  );
}

async function InviteView({ params }: Pick<PageProps<"/invite/[code]">, "params">) {
  await io(); // 미리 만들어 두지 않고 요청이 올 때마다 새로 그림
  const { code } = await params;
  const path = `/invite/${code}`;
  return (
    <>
      <Backdrop region="강릉" size="full" />
      <SiteHeader next={path} />
      <InviteCard code={decodeURIComponent(code)} path={path} />
    </>
  );
}

async function InviteCard({ code, path }: { code: string; path: string }) {
  let invite: Invite | undefined;
  try {
    invite = await findInvite(code);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return <Notice title="초대를 불러오지 못했어요">{error.message}</Notice>;
  }
  if (!invite) {
    return (
      <Notice title="초대 링크를 찾을 수 없어요">
        주소가 잘렸을 수 있어요. 초대한 사람에게 링크를 다시 받아 주세요.
      </Notice>
    );
  }

  const user = await getPageUser();
  // 내가 구성원인 여행만 조회되므로, 결과가 있으면 이미 참여한 것
  const joined = user
    ? (unwrap(
        await user.supabase.from("trips").select("id").eq("invite_code", code).maybeSingle(),
      ) as { id: string } | null)
    : null;
  const full = invite.member_count >= invite.headcount;
  const inviter = invite.inviter_name ?? "여행장";
  const rows = [
    ["초대한 사람", invite.inviter_name ? `${inviter} (여행장)` : inviter],
    [
      "날짜",
      `${formatPeriod(invite.start_date, invite.end_date)} · ${formatNights(invite.start_date, invite.end_date)}`,
    ],
    ["인원", `${invite.headcount}명 중 ${invite.member_count}명 참여 중`],
  ];

  return (
    <main className="mx-auto flex w-full max-w-[600px] flex-1 flex-col gap-7 px-4 pt-10 pb-16 sm:pt-16">
      <PageTitle
        title={invite.title}
        sub={full ? "자리가 모두 찼어요." : `같이 갈래요? ${invite.headcount - invite.member_count}자리 남았어요.`}
      />
      <div className={`flex flex-col gap-4 p-5 sm:p-8 ${panelClass}`}>
        <p className="flex items-center gap-3 font-medium text-sub">
          <Avatar name={inviter} />
          {inviter} 님이 초대했어요
        </p>
        <dl className="flex flex-col gap-3 rounded-[16px] bg-soft p-4 sm:p-5">
          {rows.map(([name, value]) => (
            <div key={name} className="flex items-baseline justify-between gap-4">
              <dt className="shrink-0 text-sm text-sub">{name}</dt>
              <dd className="text-right text-[15px] font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {joined ? (
          <>
            <p className="text-center text-sm text-sub">이미 참여한 여행이에요.</p>
            <Link href={`/trips/${joined.id}/plan`} className={buttonClass("accent")}>
              여행으로 가기
            </Link>
          </>
        ) : (
          <>
            {full && (
              <p className="rounded-[16px] border border-warn/40 bg-panel backdrop-blur-xl text-warn px-4 py-3 text-sm font-medium">
                정원이 찼어요. 참여하려면 여행장에게 인원을 늘려 달라고 해 주세요.
              </p>
            )}
            {user ? (
              <JoinButton code={code} full={full} />
            ) : (
              <Link href={loginPath(path)} className={buttonClass("accent")}>
                로그인하고 참여하기
              </Link>
            )}
            <Link href="/" className={buttonClass("outline")}>
              이번에는 참여하지 않기
            </Link>
            {!user && (
              <p className="text-center text-[13px] text-sub">로그인하면 이 초대로 돌아와요.</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}

// 로그인하지 않아도 볼 수 있음. 초대 코드를 마구 넣어 보는 것은 API와 똑같이 막음
async function findInvite(code: string) {
  const address = (await headers()).get("x-forwarded-for") ?? "unknown";
  limitCalls(`invite:${address}`, 60, 10);
  const supabase = await getSupabase();
  const [invite] = unwrap(await supabase.rpc("get_invite", { p_code: code })) as Invite[];
  return invite;
}
