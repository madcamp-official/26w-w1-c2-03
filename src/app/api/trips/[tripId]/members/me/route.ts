import { requireTrip } from "@/lib/api/auth";
import { api, ok, unwrap } from "@/lib/api/http";
import {
  bool, int, lat, lng, nullable, oneOf, pickChanges, readBody, str, strList, won,
} from "@/lib/api/validate";

// 내 출발지와 여행 조건 입력
export const PATCH = api<{ tripId: string }>(async (request, { tripId }) => {
  const { supabase, userId } = await requireTrip(tripId);
  const changes = pickChanges(await readBody(request), {
    departure_place: nullable(str(100)),
    departure_lat: nullable(lat),
    departure_lng: nullable(lng),
    preferred_mode: nullable(oneOf("car", "transit")),
    preferences: strList(20, 30),
    budget: nullable(won),
    is_driver: bool,
    car_seats: nullable(int(1, 15)),
  });
  // 출발지 이름만 바꾸면 예전 좌표가 남지 않도록 비움
  if (changes.departure_place !== undefined) {
    changes.departure_lat ??= null;
    changes.departure_lng ??= null;
  }
  return ok(
    unwrap(
      await supabase
        .from("trip_members")
        .update(changes)
        .eq("trip_id", tripId)
        .eq("user_id", userId)
        .select(
          "user_id, role, departure_place, departure_lat, departure_lng, preferred_mode, preferences, budget, is_driver, car_seats",
        )
        .single(),
    ),
  );
});
