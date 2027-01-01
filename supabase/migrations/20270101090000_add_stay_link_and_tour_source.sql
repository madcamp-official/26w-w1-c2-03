-- 1. 일정에서 숙소를 가리킬 수 있게 연결 (kind가 'stay'인 줄에서 사용)
alter table public.itinerary_items
  add column accommodation_id uuid,
  add foreign key (trip_id, accommodation_id) references public.accommodations (trip_id, id)
    on delete set null (accommodation_id),
  add constraint itinerary_items_one_target_check
    check (num_nonnulls(place_id, accommodation_id) <= 1); -- 장소나 숙소 중 하나만

-- 2. 한국관광공사에서 가져온 장소와 숙소를 구분하고, 같은 곳이 두 번 담기지 않게 함
--    external_id = 한국관광공사의 콘텐츠 번호(contentid). 직접 추가한 곳은 비워 둠
alter table public.places
  drop constraint places_source_check,
  add constraint places_source_check check (source in ('manual', 'ai', 'tour_api')),
  add column external_id text,
  add unique (trip_id, external_id);

alter table public.accommodations
  drop constraint accommodations_source_check,
  add constraint accommodations_source_check check (source in ('manual', 'ai', 'tour_api')),
  add column external_id text,
  add unique (trip_id, external_id);

-- 3. 일정 저장 함수가 accommodation_id도 저장하도록 수정
create or replace function public.replace_itinerary_items(p_itinerary_id uuid, p_items jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  v_trip_id uuid;
begin
  select trip_id into v_trip_id from public.itineraries where id = p_itinerary_id for update;
  if v_trip_id is null then raise exception 'ITINERARY_NOT_FOUND'; end if;
  delete from public.itinerary_items where itinerary_id = p_itinerary_id;
  insert into public.itinerary_items
    (id, trip_id, itinerary_id, day, position, kind, place_id, accommodation_id, title, start_time,
     duration_minutes, travel_mode, travel_minutes, memo, visit_status)
  select coalesce(i.id, gen_random_uuid()), v_trip_id, p_itinerary_id, i.day, i.position,
         coalesce(i.kind, 'place'), i.place_id, i.accommodation_id, i.title, i.start_time,
         i.duration_minutes, i.travel_mode, i.travel_minutes, i.memo, coalesce(i.visit_status, 'planned')
  from jsonb_to_recordset(p_items) as i (
    id uuid, day int, position int, kind text, place_id uuid, accommodation_id uuid, title text,
    start_time time, duration_minutes int, travel_mode text, travel_minutes int, memo text,
    visit_status text);
end;
$$;
