import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { requireUser } from "@/lib/api/auth";
import { ApiError, unwrap } from "@/lib/api/http";
import { loginPath } from "@/lib/call-api";

// 화면(page.tsx)에서 로그인한 사람을 확인할 때 사용. 로그인하지 않았으면 null
export const getPageUser = cache(async () => {
  await io();
  try {
    const { supabase, userId } = await requireUser();
    const profile = unwrap(
      await supabase.from("profiles").select("name").eq("id", userId).maybeSingle(),
    ) as { name: string } | null;
    return { supabase, userId, name: profile?.name ?? "여행자" };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

// 로그인하지 않았으면 로그인 화면으로 보내고, 로그인한 뒤 next로 돌아오게 함
export async function requirePageUser(next: string) {
  return (await getPageUser()) ?? redirect(loginPath(next));
}
