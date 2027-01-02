import { getSupabase } from "@/lib/api/auth";
import { api, notFound, ok, unwrap } from "@/lib/api/http";
import { limitCalls } from "@/lib/api/limit";

// 초대 정보. 로그인하지 않아도 볼 수 있음
export const GET = api<{ code: string }>(async (request, { code }) => {
  // 초대 코드를 마구 넣어 보는 것을 막음
  limitCalls(`invite:${request.headers.get("x-forwarded-for") ?? "unknown"}`, 60, 10);
  const supabase = await getSupabase();
  const [invite] = unwrap(await supabase.rpc("get_invite", { p_code: code })) as object[];
  if (!invite) throw notFound("초대 링크를 찾을 수 없어요", "INVITE_NOT_FOUND");
  return ok(invite);
});
