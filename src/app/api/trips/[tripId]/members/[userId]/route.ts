import { requireTrip } from "@/lib/api/auth";
import { api, ApiError, notFound, ok, unwrap } from "@/lib/api/http";
import { isUuid, oneOf, pick, readBody } from "@/lib/api/validate";

type Params = { tripId: string; userId: string };

// 권한 변경 (여행장만)
export const PATCH = api<Params>(async (request, { tripId, userId }) => {
  const { supabase } = await requireTrip(tripId, "own");
  if (!isUuid(userId)) throw notFound("구성원을 찾을 수 없어요", "MEMBER_NOT_FOUND");
  const { role } = pick(await readBody(request), { role: oneOf("editor", "viewer") }, ["role"]);
  unwrap(
    await supabase.rpc("set_member_role", { p_trip_id: tripId, p_user_id: userId, p_role: role }),
  );
  return ok({ user_id: userId, role });
});

// 내보내기(여행장) 또는 나가기(본인)
export const DELETE = api<Params>(async (_request, { tripId, userId }) => {
  const me = await requireTrip(tripId);
  if (!isUuid(userId)) throw notFound("구성원을 찾을 수 없어요", "MEMBER_NOT_FOUND");
  const isMe = me.userId === userId.toLowerCase();
  if (!isMe && me.role !== "owner") throw new ApiError(403, "FORBIDDEN", "여행장만 내보낼 수 있어요");
  if (isMe && me.role === "owner") {
    throw new ApiError(409, "OWNER_CANNOT_LEAVE", "여행장은 나갈 수 없어요. 여행을 삭제해 주세요");
  }
  const removed = unwrap(
    await me.supabase
      .from("trip_members")
      .delete()
      .eq("trip_id", tripId)
      .eq("user_id", userId)
      .select("user_id"),
  );
  if (removed.length === 0) throw notFound("구성원을 찾을 수 없어요", "MEMBER_NOT_FOUND");
  return ok({ user_id: userId });
});
