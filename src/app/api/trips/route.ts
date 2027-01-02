import { requireUser } from "@/lib/api/auth";
import { api, badRequest, ok, unwrap } from "@/lib/api/http";
import { date, int, oneOf, pick, readBody, str } from "@/lib/api/validate";
import { listTrips } from "@/lib/trips/list";

// 내 여행 목록. ?filter=all, upcoming(예정), ongoing(진행 중), past(지난)
export const GET = api(async (request) => {
  const { supabase, userId } = await requireUser();
  const filter = oneOf("all", "upcoming", "ongoing", "past")(
    new URL(request.url).searchParams.get("filter") ?? "all",
    "filter",
  );
  const trips = await listTrips(supabase, userId);
  return ok(filter === "all" ? trips : trips.filter((trip) => trip.period === filter));
});

// 여행 만들기. 만든 사람이 여행장이 되고 6단계가 함께 생김
export const POST = api(async (request) => {
  const { supabase } = await requireUser();
  const input = pick(
    await readBody(request),
    { title: str(50), start_date: date, end_date: date, headcount: int(1, 30) },
    ["title", "start_date", "end_date", "headcount"],
  );
  if (input.end_date < input.start_date) throw badRequest("끝나는 날이 시작하는 날보다 빨라요");
  const id = unwrap(
    await supabase.rpc("create_trip", {
      p_title: input.title,
      p_start_date: input.start_date,
      p_end_date: input.end_date,
      p_headcount: input.headcount,
    }),
  );
  const { invite_code } = unwrap(
    await supabase.from("trips").select("invite_code").eq("id", id).single(),
  );
  return ok({ id, invite_code }, 201);
});
