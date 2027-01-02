import { requireUser } from "@/lib/api/auth";
import { api, ApiError, ok, unwrap } from "@/lib/api/http";
import { nullable, pickChanges, readBody, str, url } from "@/lib/api/validate";

const COLUMNS = "id, name, avatar_url, created_at";

// 프로필은 가입할 때 DB가 자동으로 만듦. 없으면 서버 문제
function answer(userId: string, email: string | null, profile: object | null) {
  if (!profile) throw new ApiError(500, "INTERNAL_ERROR", "프로필을 찾을 수 없어요");
  return ok({ user: { id: userId, email }, profile });
}

// 내 정보
export const GET = api(async () => {
  const { supabase, userId, email } = await requireUser();
  const profile = unwrap(
    await supabase.from("profiles").select(COLUMNS).eq("id", userId).maybeSingle(),
  );
  return answer(userId, email, profile);
});

// 내 프로필 수정
export const PATCH = api(async (request) => {
  const { supabase, userId, email } = await requireUser();
  const changes = pickChanges(await readBody(request), { name: str(50), avatar_url: nullable(url) });
  const profile = unwrap(
    await supabase.from("profiles").update(changes).eq("id", userId).select(COLUMNS).maybeSingle(),
  );
  return answer(userId, email, profile);
});
