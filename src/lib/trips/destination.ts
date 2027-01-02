import type { Supabase } from "@/lib/api/auth";
import { badRequest, unwrap } from "@/lib/api/http";
import { locate } from "@/lib/geo/locate";

// 확정한 여행지와 그 위치. 장소·숙소 추천은 여행지를 확정한 뒤에만 가능
export async function getConfirmedDestination(supabase: Supabase, tripId: string) {
  const trip = unwrap(
    await supabase.from("trips").select("destination_id").eq("id", tripId).single(),
  );
  const destination = trip.destination_id
    ? unwrap(
        await supabase
          .from("destinations")
          .select("id, name, lat, lng")
          .eq("id", trip.destination_id)
          .maybeSingle(),
      )
    : null;
  if (!destination) throw badRequest("먼저 여행지를 확정해 주세요", "DESTINATION_REQUIRED");
  const location = await locate(destination.name, destination.lat, destination.lng);
  return { id: destination.id as string, name: destination.name as string, location };
}

// 이미 담은 관광공사 장소(또는 숙소)를 표시하기 위한 콘텐츠 번호 -> id 목록
export async function getSavedSpots(
  supabase: Supabase,
  table: "places" | "accommodations",
  tripId: string,
) {
  const rows = unwrap(
    await supabase
      .from(table)
      .select("id, external_id")
      .eq("trip_id", tripId)
      .eq("source", "tour_api"),
  );
  return new Map(rows.map((row) => [row.external_id as string, row.id as string]));
}

// 지금 확정된 여행지의 id. 새로 담는 장소·숙소에 함께 적어 둠
export async function getDestinationId(supabase: Supabase, tripId: string) {
  return unwrap(await supabase.from("trips").select("destination_id").eq("id", tripId).single())
    .destination_id as string | null;
}
