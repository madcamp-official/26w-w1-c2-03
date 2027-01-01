
-- MOYEO: permissions, RLS policy cleanup, schema alignment, and FK indexes
-- Existing tables are empty; this migration is additive except for a redundant
-- non-unique ordering index replaced by a unique ordering index.

begin;

-- 1) Grant only the column-level UPDATE permissions needed by the application.
-- No table-level UPDATE grant is added. In particular, trip_members.role,
-- trip_id, and user_id remain non-updatable by normal authenticated clients.
grant update (name, avatar_url)
  on table public.profiles to authenticated;

grant update (
  title, start_date, end_date, headcount,
  destination_id, accommodation_id, itinerary_id,
  transport_mode, meeting_place, meeting_lat, meeting_lng, meeting_at
) on table public.trips to authenticated;

grant update (
  departure_place, departure_lat, departure_lng,
  preferred_mode, preferences, budget, is_driver, car_seats
) on table public.trip_members to authenticated;

grant update (status)
  on table public.trip_steps to authenticated;

-- 2) Align the real schema with the latest MOYEO DB design.
alter table public.places
  add column if not exists external_id text;

alter table public.accommodations
  add column if not exists external_id text;

alter table public.places
  drop constraint if exists places_source_check;

alter table public.places
  add constraint places_source_check
  check (source in ('manual', 'ai', 'tour_api'));

alter table public.accommodations
  drop constraint if exists accommodations_source_check;

alter table public.accommodations
  add constraint accommodations_source_check
  check (source in ('manual', 'ai', 'tour_api'));

create unique index if not exists places_trip_source_external_id_uidx
  on public.places (trip_id, source, external_id)
  where external_id is not null;

create unique index if not exists accommodations_trip_source_external_id_uidx
  on public.accommodations (trip_id, source, external_id)
  where external_id is not null;

alter table public.itinerary_items
  add column if not exists accommodation_id uuid;

alter table public.itinerary_items
  drop constraint if exists itinerary_items_trip_id_accommodation_id_fkey;

alter table public.itinerary_items
  add constraint itinerary_items_trip_id_accommodation_id_fkey
  foreign key (trip_id, accommodation_id)
  references public.accommodations (trip_id, id);

alter table public.itinerary_items
  drop constraint if exists itinerary_items_target_kind_check;

alter table public.itinerary_items
  add constraint itinerary_items_target_kind_check
  check (
    (kind = 'place' and place_id is not null and accommodation_id is null)
    or
    (kind = 'stay' and place_id is null and accommodation_id is not null)
    or
    (kind = 'etc' and place_id is null and accommodation_id is null)
  );

-- Preserve one display position per itinerary day.
drop index if exists public.itinerary_items_itinerary_id_day_position_idx;

create unique index if not exists itinerary_items_itinerary_day_position_uidx
  on public.itinerary_items (itinerary_id, day, position);

-- 3) Allow the itinerary replacement RPC to persist accommodation references.
create or replace function public.replace_itinerary_items(
  p_itinerary_id uuid,
  p_items jsonb
)
returns void
language plpgsql
set search_path = ''
as $function$
declare
  v_trip_id uuid;
begin
  select trip_id
    into v_trip_id
  from public.itineraries
  where id = p_itinerary_id
  for update;

  if v_trip_id is null then
    raise exception 'ITINERARY_NOT_FOUND';
  end if;

  delete from public.itinerary_items
  where itinerary_id = p_itinerary_id;

  insert into public.itinerary_items (
    id, trip_id, itinerary_id, day, position, kind,
    place_id, accommodation_id, title, start_time,
    duration_minutes, travel_mode, travel_minutes, memo, visit_status
  )
  select
    coalesce(i.id, gen_random_uuid()),
    v_trip_id,
    p_itinerary_id,
    i.day,
    i.position,
    coalesce(
      i.kind,
      case
        when i.accommodation_id is not null then 'stay'
        when i.place_id is not null then 'place'
        else 'etc'
      end
    ),
    i.place_id,
    i.accommodation_id,
    i.title,
    i.start_time,
    i.duration_minutes,
    i.travel_mode,
    i.travel_minutes,
    i.memo,
    coalesce(i.visit_status, 'planned')
  from jsonb_to_recordset(coalesce(p_items, '[]'::jsonb)) as i (
    id uuid,
    day int,
    position int,
    kind text,
    place_id uuid,
    accommodation_id uuid,
    title text,
    start_time time,
    duration_minutes int,
    travel_mode text,
    travel_minutes int,
    memo text,
    visit_status text
  );
end;
$function$;

-- 4) Remove duplicate permissive SELECT paths without changing the intended
-- access model: all trip members can read; only the user's own vote/pick can
-- be inserted, changed, or deleted.
drop policy if exists "숙소 내 투표" on public.accommodation_votes;

create policy "숙소 투표 추가"
  on public.accommodation_votes
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));

create policy "숙소 투표 변경"
  on public.accommodation_votes
  for update to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id))
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));

create policy "숙소 투표 취소"
  on public.accommodation_votes
  for delete to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id));


drop policy if exists "여행지 내 투표" on public.destination_votes;

create policy "여행지 투표 추가"
  on public.destination_votes
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));

create policy "여행지 투표 변경"
  on public.destination_votes
  for update to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id))
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));

create policy "여행지 투표 취소"
  on public.destination_votes
  for delete to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id));


drop policy if exists "장소 내 선택" on public.place_picks;

create policy "장소 선택 추가"
  on public.place_picks
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));

create policy "장소 선택 변경"
  on public.place_picks
  for update to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id))
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));

create policy "장소 선택 취소"
  on public.place_picks
  for delete to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id));


-- These tables retain their separate member-read policies; write permissions
-- are split into INSERT / UPDATE / DELETE so SELECT is not permissively duplicated.
drop policy if exists "일정안 편집" on public.itineraries;

create policy "일정안 추가"
  on public.itineraries
  for insert to authenticated
  with check (private.can_edit(trip_id));

create policy "일정안 수정"
  on public.itineraries
  for update to authenticated
  using (private.can_edit(trip_id))
  with check (private.can_edit(trip_id));

create policy "일정안 삭제"
  on public.itineraries
  for delete to authenticated
  using (private.can_edit(trip_id));


drop policy if exists "방문 순서 편집" on public.itinerary_items;

create policy "방문 순서 추가"
  on public.itinerary_items
  for insert to authenticated
  with check (private.can_edit(trip_id));

create policy "방문 순서 수정"
  on public.itinerary_items
  for update to authenticated
  using (private.can_edit(trip_id))
  with check (private.can_edit(trip_id));

create policy "방문 순서 삭제"
  on public.itinerary_items
  for delete to authenticated
  using (private.can_edit(trip_id));


drop policy if exists "경로 저장" on public.member_routes;

create policy "경로 추가"
  on public.member_routes
  for insert to authenticated
  with check (private.can_edit(trip_id));

create policy "경로 수정"
  on public.member_routes
  for update to authenticated
  using (private.can_edit(trip_id))
  with check (private.can_edit(trip_id));

create policy "경로 삭제"
  on public.member_routes
  for delete to authenticated
  using (private.can_edit(trip_id));


-- 5) Add indexes for foreign keys reported by the database linter.
create index if not exists accommodation_votes_trip_accommodation_idx
  on public.accommodation_votes (trip_id, accommodation_id);

create index if not exists accommodations_added_by_idx
  on public.accommodations (added_by);

create index if not exists accommodations_trip_destination_idx
  on public.accommodations (trip_id, destination_id);

create index if not exists destination_votes_trip_destination_idx
  on public.destination_votes (trip_id, destination_id);

create index if not exists destinations_added_by_idx
  on public.destinations (added_by);

create index if not exists itinerary_items_trip_itinerary_idx
  on public.itinerary_items (trip_id, itinerary_id);

create index if not exists itinerary_items_trip_place_idx
  on public.itinerary_items (trip_id, place_id);

create index if not exists member_routes_trip_destination_idx
  on public.member_routes (trip_id, destination_id);

create index if not exists place_picks_trip_place_idx
  on public.place_picks (trip_id, place_id);

create index if not exists places_added_by_idx
  on public.places (added_by);

create index if not exists places_trip_destination_idx
  on public.places (trip_id, destination_id);

create index if not exists trips_created_by_idx
  on public.trips (created_by);

create index if not exists trips_id_destination_idx
  on public.trips (id, destination_id);

create index if not exists trips_id_accommodation_idx
  on public.trips (id, accommodation_id);

create index if not exists trips_id_itinerary_idx
  on public.trips (id, itinerary_id);

-- 6) The RLS auto-enable event trigger must not be callable via the Data API.
revoke all privileges on function public.rls_auto_enable()
  from public, anon, authenticated, service_role;

commit;
;
