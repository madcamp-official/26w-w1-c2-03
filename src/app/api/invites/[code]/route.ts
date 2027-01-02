import { getSupabase } from "@/lib/api/auth";
import { api, notFound, ok, unwrap } from "@/lib/api/http";

// 초대 정보. 로그인하지 않아도 볼 수 있음
export const GET = api<{ code: string }>(async (_request, { code }) => {
  const supabase = await getSupabase();
  const [invite] = unwrap(await supabase.rpc("get_invite", { p_code: code })) as object[];
  if (!invite) throw notFound("초대 링크를 찾을 수 없어요", "INVITE_NOT_FOUND");
  return ok(invite);
});
