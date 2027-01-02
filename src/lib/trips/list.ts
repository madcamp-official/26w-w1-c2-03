import type { Role, Supabase } from "@/lib/api/auth";
import { unwrap } from "@/lib/api/http";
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

export type Period = "upcoming" | "ongoing" | "past";

const periodOf = (trip: Pick<TripRow, "start_date" | "end_date">, today: string): Period =>
  trip.start_date > today ? "upcoming" : trip.end_date < today ? "past" : "ongoing";

// 내가 구성원인 여행 목록. API와 내 여행 화면이 함께 씀
export async function listTrips(supabase: Supabase, userId: string) {
  const rows = unwrap(
    await supabase
      .from("trip_members")
      .select(
        "role, trip:trips!inner(id, title, start_date, end_date, headcount, created_at, trip_members(count), trip_steps(step, status), destination:destinations!trips_id_destination_id_fkey(id, name))",
      )
      .eq("user_id", userId),
  ) as unknown as { role: Role; trip: TripRow }[];

  const today = todayInKorea();
  return rows
    .map(({ role, trip: { trip_members, trip_steps, ...trip } }) => ({
      ...trip,
      my_role: role,
      member_count: trip_members[0]?.count ?? 0,
      steps: trip_steps.toSorted((a, b) => a.step - b.step),
      period: periodOf(trip, today),
    }))
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
}
