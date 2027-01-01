-- 일정에 들어간 장소나 숙소, 그리고 그런 여행을 삭제할 수 있게 함
-- 장소나 숙소를 지우면 일정의 줄은 남고 연결만 비워짐

-- 숙소를 지우면 연결을 비움 (장소는 이미 이렇게 동작함)
alter table public.itinerary_items
  drop constraint itinerary_items_trip_id_accommodation_id_fkey,
  add constraint itinerary_items_trip_id_accommodation_id_fkey
    foreign key (trip_id, accommodation_id) references public.accommodations (trip_id, id)
    on delete set null (accommodation_id);

-- place에는 숙소를, stay에는 장소를 연결할 수 없음. 연결이 비어 있는 것은 허용
alter table public.itinerary_items
  drop constraint itinerary_items_target_kind_check,
  add constraint itinerary_items_target_kind_check check (
    (kind = 'place' and accommodation_id is null)
    or (kind = 'stay' and place_id is null)
    or (kind = 'etc' and place_id is null and accommodation_id is null)
  );
