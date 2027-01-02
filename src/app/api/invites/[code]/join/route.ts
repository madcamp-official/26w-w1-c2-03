import { requireUser } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";

// 초대 참여. 이미 참여한 여행이면 그 여행 id를 그대로 돌려줌
export const POST = api<{ code: string }>(async (_request, { code }) => {
  const { supabase } = await requireUser();
  return ok({ trip_id: unwrap(await supabase.rpc("join_trip", { p_code: code })) });
});
