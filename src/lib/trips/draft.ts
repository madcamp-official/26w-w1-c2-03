import type { Supabase } from "@/lib/api/auth";
import { badRequest, unwrap } from "@/lib/api/http";
import { tripDays } from "@/lib/date";
import { distanceKm } from "@/lib/geo/regions";
import { loadPlaces } from "./load";
import { arrangeDay } from "./travel";
import type { Place, Stay, Trip } from "./types";

// AI 없이 희망 장소만으로 A/B/C 일정을 만듦. 가까운 곳끼리 묶고 점심과 저녁을 끼워 넣음

const MEAL_WON = 15_000; // 가격을 모르는 식사 한 끼의 어림값(1인)
type Picked = Place & { picks: number };
type Kind = "place" | "stay" | "etc";
type Draft = {
  kind: Kind;
  place?: Place;
  stay?: Stay;
  title: string;
  start_time: string | null;
  duration_minutes: number;
  travel_mode: null;
  travel_minutes: null;
};

const byPicks = (a: Picked, b: Picked) => b.picks - a.picks;
const byCost = (a: Picked, b: Picked) =>
  (a.cost_per_person ?? Infinity) - (b.cost_per_person ?? Infinity) || byPicks(a, b);

const STYLES = [
  { label: "A", title: "여유로운 일정", perDay: 2, order: byPicks, about: "하루에 두 곳 정도만 천천히 둘러봐요." },
  { label: "B", title: "알차게 도는 일정", perDay: 4, order: byPicks, about: "하루에 네 곳까지 많이 둘러봐요." },
  { label: "C", title: "알뜰한 일정", perDay: 3, order: byCost, about: "비용을 적어 둔 곳 중 저렴한 곳부터 넣었어요." },
];

const hasPoint = (spot?: { lat: number | null; lng: number | null } | null): spot is { lat: number; lng: number } =>
  spot?.lat != null && spot.lng != null;

// from에서 가장 가까운 곳을 rest에서 꺼냄. 위치를 모르면 앞에서부터
function takeNearest(rest: Picked[], from: { lat: number; lng: number } | null) {
  const distance = (place: Picked) => (from && hasPoint(place) ? distanceKm(from, place) : Infinity);
  const best = rest.reduce((a, b) => (distance(b) < distance(a) ? b : a));
  rest.splice(rest.indexOf(best), 1);
  return best;
}

export function draftPlan(
  style: (typeof STYLES)[number],
  places: Picked[],
  stay: Stay | null,
  days: number,
  headcount: number,
  preferred: "car" | "transit",
) {
  // 마지막 날은 돌아가야 하므로 절반만 넣음
  const room = Array.from({ length: days }, (_, index) =>
    days > 1 && index === days - 1 ? Math.ceil(style.perDay / 2) : style.perDay,
  );
  const total = room.reduce((sum, count) => sum + count, 0);
  const sights = places.filter((place) => place.category !== "food").toSorted(style.order).slice(0, total);
  const foods = places.filter((place) => place.category === "food").toSorted(style.order).slice(0, days * 2 - (days > 1 ? 1 : 0));

  // 고른 곳들을 가까운 순서로 한 줄로 세운 다음 날짜별로 자름
  const route: Picked[] = [];
  const rest = [...sights];
  let here: { lat: number; lng: number } | null = hasPoint(stay) ? stay : null;
  while (rest.length) {
    const next = takeNearest(rest, here);
    route.push(next);
    if (hasPoint(next)) here = next;
  }

  let used = 0;
  let filled = 0;
  let food = 0;
  const items = room.flatMap((count, index) => {
    const last = days > 1 && index === days - 1;
    filled += count;
    const until = Math.round((route.length * filled) / total);
    const visits = route.slice(used, until);
    used = until;

    const list: Draft[] = [];
    const empty = { travel_mode: null, travel_minutes: null };
    const visit = (place: Picked, start: string | null) =>
      list.push({
        kind: "place",
        place,
        title: place.name,
        start_time: start,
        duration_minutes: place.category === "food" ? 70 : place.category === "activity" ? 120 : 90,
        ...empty,
      });
    const eat = (name: string, start: string) => {
      const before = list.findLast((item) => hasPoint(item.place))?.place ?? visits.find(hasPoint);
      const place = foods.length ? takeNearest(foods, hasPoint(before) ? before : null) : null;
      food += place?.cost_per_person ?? MEAL_WON;
      if (place) visit(place, start);
      else list.push({ kind: "etc", title: name, start_time: start, duration_minutes: 70, ...empty });
    };

    const morning = Math.floor(visits.length / 2);
    visits.slice(0, morning).forEach((place, order) => visit(place, order ? null : index ? "10:00" : "11:00"));
    eat("점심 식사", "12:30");
    visits.slice(morning).forEach((place) => visit(place, null));
    if (!last) {
      eat("저녁 식사", "18:00");
      if (stay && days > 1) {
        list.push({ kind: "stay", stay, title: stay.name, start_time: null, duration_minutes: 0, ...empty });
      }
    }
    return arrangeDay(list, (item) => item.stay ?? item.place, preferred).map(({ place, stay, ...item }, order) => ({
      ...item,
      day: index + 1,
      position: order + 1,
      place_id: place?.id ?? null,
      accommodation_id: stay?.id ?? null,
      memo: null,
    }));
  });

  return {
    label: style.label,
    title: style.title,
    summary: `${style.about} 식사비는 가격을 모르면 한 끼 15,000원으로 계산했고, 교통비는 빠져 있어요.`,
    cost_transport: 0,
    cost_stay: stay?.total_price ?? 0,
    cost_food: food * headcount,
    cost_activity: sights.reduce((sum, place) => sum + (place.cost_per_person ?? 0), 0) * headcount,
    items,
  };
}

export async function draftItineraries(supabase: Supabase, tripId: string): Promise<number> {
  const trip = unwrap(await supabase.from("trips").select("*").eq("id", tripId).single()) as Trip;
  if (!trip.destination_id) throw badRequest("먼저 여행지를 확정해 주세요", "DESTINATION_REQUIRED");
  const [places, picks, stay] = await Promise.all([
    loadPlaces(supabase, trip),
    supabase.from("place_picks").select("place_id").eq("trip_id", tripId),
    trip.accommodation_id
      ? supabase.from("accommodations").select("*").eq("id", trip.accommodation_id).maybeSingle()
      : { data: null, error: null },
  ]);
  if (places.length === 0) throw badRequest("먼저 희망 장소를 담아 주세요", "PLACES_REQUIRED");
  const allPicks = unwrap(picks);
  const counted = places.map((place) => ({
    ...place,
    picks: allPicks.filter((pick) => pick.place_id === place.id).length,
  }));
  const days = tripDays(trip.start_date, trip.end_date);
  const plans = STYLES.map((style) =>
    draftPlan(
      style,
      counted,
      unwrap(stay) as Stay | null,
      days,
      trip.headcount,
      trip.transport_mode === "car" ? "car" : "transit",
    ),
  );
  return unwrap(await supabase.rpc("save_itineraries", { p_trip_id: tripId, p_plans: plans }));
}
