import {
  int, lat, lng, nullable, oneOf, str, time, url, won,
} from "@/lib/api/validate";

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

// 추가할 때만 받는 칸: 어디서 가져왔는지
export const sourceFields = {
  source: oneOf("manual", "ai", "tour_api"),
  external_id: nullable(str(50)),
};
