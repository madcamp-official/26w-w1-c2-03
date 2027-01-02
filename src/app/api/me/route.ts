import { requireUser } from "@/lib/api/auth";
import { api, notFound, ok, unwrap } from "@/lib/api/http";
import { nullable, pickChanges, readBody, str, url } from "@/lib/api/validate";

const COLUMNS = "id, name, avatar_url";

// 내 프로필
export const GET = api(async () => {
  const { supabase, userId } = await requireUser();
  const me = unwrap(
    await supabase.from("profiles").select(COLUMNS).eq("id", userId).maybeSingle(),
  );
  if (!me) throw notFound("프로필을 찾을 수 없어요");
  return ok(me);
});

// 내 프로필 수정
export const PATCH = api(async (request) => {
  const { supabase, userId } = await requireUser();
  const changes = pickChanges(await readBody(request), { name: str(50), avatar_url: nullable(url) });
  const me = unwrap(
    await supabase.from("profiles").update(changes).eq("id", userId).select(COLUMNS).maybeSingle(),
  );
  if (!me) throw notFound("프로필을 찾을 수 없어요");
  return ok(me);
});
