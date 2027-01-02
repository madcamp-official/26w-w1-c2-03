import { requireUser } from "@/lib/api/auth";
import { api, badRequest, ok, unwrap } from "@/lib/api/http";
import { date, int, oneOf, pick, readBody, str } from "@/lib/api/validate";
import { todayInKorea } from "@/lib/date";

type TripRow = {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  headcount: number;
  created_at: string;
  trip_members: { count: number }[];
  trip_steps: { step: number; status: string }[];
  destination: { id: string; name: string } | null;
};

// 내 여행 목록. ?filter=all, upcoming(예정), ongoing(진행 중), past(지난)
export const GET = api(async (request) => {
  const { supabase, userId } = await requireUser();
  const filter = oneOf("all", "upcoming", "ongoing", "past")(
    new URL(request.url).searchParams.get("filter") ?? "all",
    "filter",
  );
  const rows = unwrap(
    await supabase
      .from("trip_members")
      .select(
        "role, trip:trips!inner(id, title, start_date, end_date, headcount, created_at, trip_members(count), trip_steps(step, status), destination:destinations!trips_id_destination_id_fkey(id, name))",
      )
      .eq("user_id", userId),
  ) as unknown as { role: string; trip: TripRow }[];

  const today = todayInKorea();
  const trips = rows
    .map(({ role, trip: { trip_members, trip_steps, ...trip } }) => ({
      ...trip,
      my_role: role,
      member_count: trip_members[0]?.count ?? 0,
      steps: trip_steps.toSorted((a, b) => a.step - b.step),
      period: trip.start_date > today ? "upcoming" : trip.end_date < today ? "past" : "ongoing",
    }))
    .filter((trip) => filter === "all" || trip.period === filter)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  return ok(trips);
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
