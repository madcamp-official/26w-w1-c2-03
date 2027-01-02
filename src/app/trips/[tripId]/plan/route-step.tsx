import type { TripContext } from "@/components/trip-screen";
import { RouteBoard } from "./route-board";

// 계획 6단계: 집합 장소를 정하고 구성원마다 가는 방법 비교
export function RouteStep({ trip, members, canEdit }: TripContext) {
  return (
    <RouteBoard
      trip={trip}
      members={members.map(({ user_id, name, is_me, departure_place }) => ({ user_id, name, is_me, departure_place }))}
      canEdit={canEdit}
    />
  );
}
