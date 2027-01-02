import { requireTrip } from "@/lib/api/auth";
import { api, ApiError, badRequest, ok, unwrap } from "@/lib/api/http";
import { nullable, oneOf, pick, readBody, uuid } from "@/lib/api/validate";
import { getCarRoute } from "@/lib/external/naver";
import { getTimetables } from "@/lib/external/tago";
import { locate, type Location } from "@/lib/geo/locate";

export const maxDuration = 60;

type Target = { name: string; lat: number | null; lng: number | null };

const koreaDate = (value: string) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date(value));

// 자동차: 네이버 길찾기. 비용은 차 한 대의 통행료 + 유류비
async function byCar(from: Location, to: Location) {
  const route = await getCarRoute(from, to);
  return {
    duration_minutes: route.duration_minutes,
    cost: route.toll_fare + route.fuel_price,
    steps: [route] as object[],
    detail: { basis: "자동차 한 대 기준, 지금 교통 상황" },
  };
}

// 대중교통: 기차·고속버스·시외버스 시간표. 역과 터미널 사이의 시간만 포함
async function byTransit(from: Location, to: Location, date: string, arriveBy: string | null) {
  if (!from.region || !to.region) {
    throw badRequest("가까운 역이나 터미널을 찾지 못했어요", "ROUTE_NOT_FOUND");
  }
  if (from.region.name === to.region.name) {
    throw badRequest("같은 지역이라 기차나 버스를 탈 필요가 없어요", "SAME_REGION");
  }
  const timetables = (
    await getTimetables(
      { name: from.name, region: from.region },
      { name: to.name, region: to.region },
      date,
    )
  ).map((table) => ({
    ...table,
    options: table.options.map((option) => ({
      ...option,
      // 집합 시간 전에 도착하는지. 다른 날의 시간표이거나 집합 시간이 없으면 알 수 없음
      arrives_in_time:
        arriveBy && !table.is_reference ? Date.parse(option.arrive_at) <= Date.parse(arriveBy) : null,
    })),
  }));
  // 대표 시간은 가장 빠른 편. 집합 시간에 맞는 편이 있으면 그중에서 고름
  const all = timetables.flatMap((table) => table.options);
  const inTime = all.filter((option) => option.arrives_in_time);
  const best = (inTime.length ? inTime : all).reduce((a, b) =>
    b.duration_minutes < a.duration_minutes ? b : a,
  );
  return {
    duration_minutes: best.duration_minutes,
    cost: best.fare,
    steps: [best] as object[],
    detail: { basis: "역·터미널 기준, 어른 편도 1명", best, timetables },
  };
}

// 구성원마다 이동시간과 교통비 계산
// mode: car 또는 transit, destination_id: 여행지 후보 (없으면 집합 장소까지)
export const POST = api<{ tripId: string }>(async (request, { tripId }) => {
  const { supabase } = await requireTrip(tripId, "edit");
  const { mode, destination_id } = pick(
    await readBody(request),
    { mode: oneOf("car", "transit"), destination_id: nullable(uuid) },
    ["mode"],
  );
  const trip = unwrap(
    await supabase
      .from("trips")
      .select("start_date, meeting_place, meeting_lat, meeting_lng, meeting_at")
      .eq("id", tripId)
      .single(),
  );

  let target: Target;
  if (destination_id) {
    const destination = unwrap(
      await supabase
        .from("destinations")
        .select("name, lat, lng")
        .eq("trip_id", tripId)
        .eq("id", destination_id)
        .maybeSingle(),
    );
    if (!destination) throw badRequest("이 여행에 없는 여행지예요", "INVALID_REFERENCE");
    target = destination;
  } else {
    if (!trip.meeting_place) throw badRequest("먼저 집합 장소를 정해 주세요", "MEETING_PLACE_REQUIRED");
    target = { name: trip.meeting_place, lat: trip.meeting_lat, lng: trip.meeting_lng };
  }
  const to = await locate(target.name, target.lat, target.lng);
  const arriveBy = destination_id ? null : (trip.meeting_at as string | null);
  const date = arriveBy ? koreaDate(arriveBy) : (trip.start_date as string);

  const members = unwrap(
    await supabase
      .from("trip_members")
      .select("user_id, departure_place, departure_lat, departure_lng, profile:profiles(name)")
      .eq("trip_id", tripId)
      .order("joined_at"),
  ) as unknown as {
    user_id: string;
    departure_place: string | null;
    departure_lat: number | null;
    departure_lng: number | null;
    profile: { name: string } | null;
  }[];

  // 한 명이 실패해도 나머지 구성원의 결과는 보여줌
  const failures: ApiError[] = [];
  const results = await Promise.all(
    members.map(async (member) => {
      const shared = {
        user_id: member.user_id,
        name: member.profile?.name ?? "여행자",
        from: member.departure_place,
        to: target.name,
      };
      try {
        if (!member.departure_place) {
          throw badRequest("출발지를 아직 입력하지 않았어요", "DEPARTURE_REQUIRED");
        }
        const from = await locate(member.departure_place, member.departure_lat, member.departure_lng);
        const route =
          mode === "car" ? await byCar(from, to) : await byTransit(from, to, date, arriveBy);
        return { ...shared, route, error: null };
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        failures.push(error);
        return { ...shared, route: null, error: { code: error.code, message: error.message } };
      }
    }),
  );
  // 키가 없거나 한도를 넘어서 모두 실패한 경우는 오류로 알림 (429, 502)
  const external = failures.find((error) => error.status >= 429);
  if (external && results.every((result) => !result.route)) throw external;

  const rows = results.flatMap(({ user_id, route }) =>
    route
      ? [
          {
            trip_id: tripId,
            user_id,
            destination_id: destination_id ?? null,
            mode,
            duration_minutes: route.duration_minutes,
            cost: route.cost,
            steps: route.steps,
            updated_at: new Date().toISOString(),
          },
        ]
      : [],
  );
  if (rows.length > 0) {
    unwrap(
      await supabase
        .from("member_routes")
        .upsert(rows, { onConflict: "trip_id,user_id,destination_id,mode" }),
    );
  }
  return ok({
    mode,
    destination_id: destination_id ?? null,
    date: mode === "transit" ? date : null,
    members: results.map(({ route, error, ...member }) => ({
      ...member,
      duration_minutes: route?.duration_minutes ?? null,
      cost: route?.cost ?? null,
      ...route?.detail,
      error,
    })),
  });
});
