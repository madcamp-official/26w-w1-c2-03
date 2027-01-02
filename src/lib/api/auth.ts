import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { ApiError, unwrap } from "./http";
import { isUuid } from "./validate";

export type Role = "owner" | "editor" | "viewer";
type Level = "view" | "edit" | "own";

export async function getSupabase() {
  if (!hasSupabaseEnv) {
    throw new ApiError(500, "SUPABASE_NOT_CONFIGURED", ".env.local에 Supabase 주소와 공개 키가 없어요");
  }
  return createClient();
}

// 로그인한 사람만 통과
export async function requireUser() {
  const supabase = await getSupabase();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) throw new ApiError(401, "UNAUTHENTICATED", "로그인이 필요해요");
  return { supabase, userId, email: data?.claims.email ?? null };
}

const notMember = () => new ApiError(403, "FORBIDDEN", "이 여행의 구성원만 볼 수 있어요");

// 이 여행의 구성원만 통과. 구성원이 아니면 여행이 있는지도 알려주지 않음
// view: 모두 / edit: 여행장, 함께 편집 / own: 여행장
export async function requireTrip(tripId: string, level: Level = "view") {
  const { supabase, userId } = await requireUser();
  if (!isUuid(tripId)) throw notMember();
  const member = unwrap(
    await supabase
      .from("trip_members")
      .select("role")
      .eq("trip_id", tripId)
      .eq("user_id", userId)
      .maybeSingle(),
  );
  if (!member) throw notMember();
  const role = member.role as Role;
  if ((level === "edit" && role === "viewer") || (level === "own" && role !== "owner")) {
    throw new ApiError(403, "FORBIDDEN", "권한이 없어요");
  }
  return { supabase, userId, role };
}

export type Supabase = Awaited<ReturnType<typeof getSupabase>>;
