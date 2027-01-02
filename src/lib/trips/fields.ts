import { badRequest } from "@/lib/api/http";
import {
  int, lat, lng, nullable, oneOf, str, time, url, uuid, won,
} from "@/lib/api/validate";

const contentId = (value: unknown, name: string) => {
  if (typeof value !== "string" || !/^\d{1,20}$/.test(value)) {
    throw badRequest(`${name}은(는) 관광공사 콘텐츠 번호여야 해요`);
  }
  return value;
};

// 장소와 숙소를 추가하거나 고칠 때 받는 칸
const shared = {
  address: nullable(str(200)),
  phone: nullable(str(100)),
  lat: nullable(lat),
  lng: nullable(lng),
  image_url: nullable(url),
  link_url: nullable(url),
  reservation_status: oneOf("not_needed", "needed", "planned", "done"),
  reservation_note: nullable(str(1000)),
};

export const placeFields = {
  ...shared,
  category: oneOf("sight", "food", "activity"),
  name: str(100),
  description: nullable(str(1000)),
  opening_hours: nullable(str(500)),
  cost_per_person: nullable(won),
};

export const accommodationFields = {
  ...shared,
  name: str(100),
  total_price: nullable(won),
  capacity: nullable(int(1, 100)),
  check_in: nullable(time),
  check_out: nullable(time),
};

// 추가할 때만 받는 칸. destination_id를 안 보내면 지금 확정된 여행지로 적음
export const newSpotFields = {
  destination_id: nullable(uuid),
  external_id: nullable(contentId),
};

// 관광공사 콘텐츠 번호가 있으면 추천에서 고른 것, 없으면 직접 입력한 것
export const sourceOf = (externalId?: string | null) => (externalId ? "tour_api" : "manual");

// 일정 항목에서 자유롭게 고칠 수 있는 칸
export const itemFields = {
  title: str(100),
  start_time: nullable(time),
  duration_minutes: nullable(int(0, 1440)),
  travel_mode: nullable(oneOf("car", "transit", "walk")),
  travel_minutes: nullable(int(0, 1440)),
  memo: nullable(str(500)),
  visit_status: oneOf("planned", "visiting", "visited"),
};
