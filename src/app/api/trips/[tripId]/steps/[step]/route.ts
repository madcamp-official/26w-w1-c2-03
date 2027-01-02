import { requireTrip } from "@/lib/api/auth";
import { api, notFound, ok, unwrap } from "@/lib/api/http";
import { oneOf, pick, readBody } from "@/lib/api/validate";

// 계획 단계(1~6)의 상태 변경
export const PATCH = api<{ tripId: string; step: string }>(async (request, { tripId, step }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  if (!/^[1-6]$/.test(step)) throw notFound("없는 단계예요");
  const { status } = pick(
    await readBody(request),
    { status: oneOf("not_started", "in_progress", "done", "needs_review") },
    ["status"],
  );
  return ok(
    unwrap(
      await supabase
        .from("trip_steps")
        .update({ status })
        .eq("trip_id", tripId)
        .eq("step", Number(step))
        .select("step, status")
        .single(),
    ),
  );
});
