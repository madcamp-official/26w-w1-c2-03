import type { TravelMode } from "./travel";
import type { SocialPopularityEvidence } from "./place-badges";

// 화면에서 쓰는 여행 자료의 모양 (DB의 표와 같은 이름)

export type Trip = {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  headcount: number;
  invite_code: string;
  destination_id: string | null;
  accommodation_id: string | null;
  itinerary_id: string | null;
  transport_mode: "car" | "transit" | "mixed" | null;
  meeting_place: string | null;
  meeting_lat: number | null;
  meeting_lng: number | null;
  meeting_at: string | null;
};

export type Member = {
  user_id: string;
  role: "owner" | "editor" | "viewer";
  name: string;
  is_me: boolean;
  departure_place: string | null;
  preferred_mode: "car" | "transit" | null;
  preferences: string[];
};

export type StepStatus = "not_started" | "in_progress" | "done" | "needs_review";
export type Step = { step: number; status: StepStatus };
export type ReservationStatus = "not_needed" | "needed" | "planned" | "done";

export type Destination = { id: string; name: string; description: string | null; lat: number | null; lng: number | null };

type SavedSpot = {
  id: string;
  destination_id: string | null;
  external_id: string | null;
  name: string;
  address: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  image_url: string | null;
  link_url: string | null;
  reservation_status: ReservationStatus;
  reservation_note: string | null;
  social_popularity?: SocialPopularityEvidence | null;
};
export type Category = "sight" | "food" | "activity";
export type Place = SavedSpot & {
  category: Category;
  description: string | null;
  opening_hours: string | null;
  cost_per_person: number | null;
};
export type Stay = SavedSpot & {
  total_price: number | null;
  capacity: number | null;
  check_in: string | null;
  check_out: string | null;
};

export type Item = {
  id: string;
  day: number;
  position: number;
  kind: "place" | "stay" | "etc";
  place_id: string | null;
  accommodation_id: string | null;
  title: string;
  start_time: string | null;
  duration_minutes: number | null;
  travel_mode: TravelMode | null;
  travel_minutes: number | null;
  memo: string | null;
  visit_status: "planned" | "visiting" | "visited";
};
export type Itinerary = {
  id: string;
  version: number;
  label: string;
  title: string;
  summary: string | null;
  cost_transport: number;
  cost_stay: number;
  cost_food: number;
  cost_activity: number;
  items: Item[];
};

export const CATEGORY: Record<Category, string> = { sight: "관광지", food: "음식점", activity: "액티비티" };
export const TRAVEL: Record<TravelMode, string> = { walk: "도보", transit: "대중교통", car: "자동차" };
export const ROLE = { owner: "여행장", editor: "함께 편집", viewer: "투표·보기만" } as const;
export const STEP_NAMES = ["구성원·조건", "여행지", "희망 장소", "숙소", "일정", "경로·교통"];
export const STEP_STATUS: Record<StepStatus, string> = {
  not_started: "미시작",
  in_progress: "진행 중",
  done: "완료",
  needs_review: "재검토 필요",
};

// POST routes/calculate의 답
type TransitOption = {
  name: string;
  from: string;
  to: string;
  depart_at: string;
  arrive_at: string;
  duration_minutes: number;
  fare: number | null;
};
export type MemberRoute = {
  user_id: string;
  name: string;
  from: string;
  to: string;
  duration_minutes: number;
  cost: number | null;
  basis: string;
  best?: TransitOption;
  timetables?: {
    kind: "train" | "express_bus" | "intercity_bus";
    timetable_date: string;
    is_reference: boolean;
    options: TransitOption[];
    booking: { name: string; url: string };
    failed: boolean;
  }[];
};
export type RouteResult = {
  routes: MemberRoute[];
  excluded: { user_id: string; name: string; reason: { code: string; message: string } }[];
};
