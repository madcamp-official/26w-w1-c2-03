-- ============================================================
-- 모여(MOYEO) DB 스키마 1차 (필수 기능)
-- 사용법: Supabase > SQL Editor > New query에 전체를 붙여넣고 Run (한 번만)
-- 중간에 오류가 나면 아무것도 만들어지지 않으니, 고친 뒤 다시 실행하면 됩니다.
-- ============================================================
begin;

-- ------------------------------------------------------------
-- 1. 표 만들기
--    uuid = 겹치지 않는 고유 번호, text = 글자, int = 정수, date = 날짜
--    references = 다른 표와 연결, check = 정해진 값만 허용
-- ------------------------------------------------------------

-- 사용자 프로필 (로그인 정보는 Supabase의 auth.users가 따로 관리)
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- 여행
create table public.trips (
  id                uuid primary key default gen_random_uuid(),
  title             text not null check (char_length(title) between 1 and 50),
  start_date        date not null,
  end_date          date not null,
  headcount         int  not null check (headcount between 1 and 30),
  invite_code       text not null unique
                    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  created_by        uuid references public.profiles (id) on delete set null,
  -- 아래는 계획을 진행하면서 확정되는 값 (처음에는 비어 있음)
  destination_id    uuid,
  accommodation_id  uuid,
  itinerary_id      uuid,
  transport_mode    text check (transport_mode in ('car', 'transit', 'mixed')),
  meeting_place     text,
  meeting_lat       double precision,
  meeting_lng       double precision,
  meeting_at        timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  check (end_date >= start_date)
);

-- 여행 구성원 (누가 어느 여행에 있고, 어떤 조건인지)
create table public.trip_members (
  trip_id          uuid not null references public.trips (id) on delete cascade,
  user_id          uuid not null references public.profiles (id) on delete cascade,
  role             text not null default 'editor'
                   check (role in ('owner', 'editor', 'viewer')), -- 여행장 / 함께 편집 / 투표·보기만
  departure_place  text,               -- 출발지 (예: 대전역)
  departure_lat    double precision,
  departure_lng    double precision,
  preferred_mode   text check (preferred_mode in ('car', 'transit')),
  preferences      text[] not null default '{}', -- 취향 (예: 맛집, 카페, 자연)
  budget           int check (budget >= 0),      -- 1인 예산(원)
  is_driver        boolean not null default false,
  car_seats        int check (car_seats between 1 and 15),
  joined_at        timestamptz not null default now(),
  primary key (trip_id, user_id)
);

-- 계획 6단계의 진행 상태
create table public.trip_steps (
  trip_id  uuid not null references public.trips (id) on delete cascade,
  step     int  not null check (step between 1 and 6),
  status   text not null default 'not_started'
           check (status in ('not_started', 'in_progress', 'done', 'needs_review')),
  primary key (trip_id, step)
);

-- 여행지 후보
create table public.destinations (
  id           uuid primary key default gen_random_uuid(),
  trip_id      uuid not null references public.trips (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 50),
  description  text,
  lat          double precision,
  lng          double precision,
  source       text not null default 'manual' check (source in ('manual', 'ai')),
  added_by     uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (trip_id, name),
  unique (trip_id, id)
);

-- 여행지 투표 (한 사람이 한 표, 다시 투표하면 바뀜)
create table public.destination_votes (
  trip_id         uuid not null,
  user_id         uuid not null,
  destination_id  uuid not null,
  created_at      timestamptz not null default now(),
  primary key (trip_id, user_id),
  foreign key (trip_id, user_id) references public.trip_members (trip_id, user_id) on delete cascade,
  foreign key (trip_id, destination_id) references public.destinations (trip_id, id) on delete cascade
);

-- 방문 희망 장소 (관광지, 음식점, 액티비티)
create table public.places (
  id                  uuid primary key default gen_random_uuid(),
  trip_id             uuid not null references public.trips (id) on delete cascade,
  destination_id      uuid,
  category            text not null check (category in ('sight', 'food', 'activity')),
  name                text not null check (char_length(name) between 1 and 100),
  description         text,
  address             text,
  phone               text,
  opening_hours       text,
  lat                 double precision,
  lng                 double precision,
  image_url           text,
  link_url            text,
  cost_per_person     int check (cost_per_person >= 0),
  reservation_status  text not null default 'not_needed'
                      check (reservation_status in ('not_needed', 'needed', 'planned', 'done')),
  reservation_note    text,            -- 예약 방법 안내
  source              text not null default 'manual' check (source in ('manual', 'ai')),
  added_by            uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  unique (trip_id, id),
  foreign key (trip_id, destination_id) references public.destinations (trip_id, id)
    on delete set null (destination_id)
);

-- 구성원별로 가고 싶다고 고른 장소 (여러 개 가능)
create table public.place_picks (
  trip_id     uuid not null,
  user_id     uuid not null,
  place_id    uuid not null,
  created_at  timestamptz not null default now(),
  primary key (place_id, user_id),
  foreign key (trip_id, user_id) references public.trip_members (trip_id, user_id) on delete cascade,
  foreign key (trip_id, place_id) references public.places (trip_id, id) on delete cascade
);

-- 숙소 후보
create table public.accommodations (
  id                  uuid primary key default gen_random_uuid(),
  trip_id             uuid not null references public.trips (id) on delete cascade,
  destination_id      uuid,
  name                text not null check (char_length(name) between 1 and 100),
  address             text,
  phone               text,
  lat                 double precision,
  lng                 double precision,
  total_price         int check (total_price >= 0),  -- 전체 숙박 총액(원)
  capacity            int check (capacity > 0),
  check_in            time,
  check_out           time,
  image_url           text,
  link_url            text,
  reservation_status  text not null default 'needed'
                      check (reservation_status in ('not_needed', 'needed', 'planned', 'done')),
  reservation_note    text,
  source              text not null default 'manual' check (source in ('manual', 'ai')),
  added_by            uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now(),
  unique (trip_id, id),
  foreign key (trip_id, destination_id) references public.destinations (trip_id, id)
    on delete set null (destination_id)
);

-- 숙소 투표 (한 사람이 한 표)
create table public.accommodation_votes (
  trip_id           uuid not null,
  user_id           uuid not null,
  accommodation_id  uuid not null,
  created_at        timestamptz not null default now(),
  primary key (trip_id, user_id),
  foreign key (trip_id, user_id) references public.trip_members (trip_id, user_id) on delete cascade,
  foreign key (trip_id, accommodation_id) references public.accommodations (trip_id, id) on delete cascade
);

-- AI 일정안 (A/B/C). 다시 생성하면 version이 1씩 올라가고 이전 일정은 남음
create table public.itineraries (
  id              uuid primary key default gen_random_uuid(),
  trip_id         uuid not null references public.trips (id) on delete cascade,
  version         int  not null,
  label           text not null check (label in ('A', 'B', 'C')),
  title           text not null,        -- 예: 맛집 중심 여유 코스
  summary         text,
  -- 1인당 예상 비용(원)
  cost_transport  int not null default 0 check (cost_transport >= 0),
  cost_stay       int not null default 0 check (cost_stay >= 0),
  cost_food       int not null default 0 check (cost_food >= 0),
  cost_activity   int not null default 0 check (cost_activity >= 0),
  created_at      timestamptz not null default now(),
  unique (trip_id, version, label),
  unique (trip_id, id)
);

-- 일정 안의 방문 순서
create table public.itinerary_items (
  id                   uuid primary key default gen_random_uuid(),
  trip_id              uuid not null,
  itinerary_id         uuid not null,
  day                  int  not null check (day >= 1),       -- 몇째 날
  position             int  not null check (position >= 1),  -- 그날 몇 번째
  kind                 text not null default 'place' check (kind in ('place', 'stay', 'etc')),
  place_id             uuid,
  title                text not null,
  start_time           time,
  duration_minutes     int check (duration_minutes >= 0),
  travel_mode          text check (travel_mode in ('car', 'transit', 'walk')), -- 이전 장소에서 오는 방법
  travel_minutes       int check (travel_minutes >= 0),
  memo                 text,
  visit_status         text not null default 'planned'
                       check (visit_status in ('planned', 'visiting', 'visited')),
  foreign key (trip_id, itinerary_id) references public.itineraries (trip_id, id) on delete cascade,
  foreign key (trip_id, place_id) references public.places (trip_id, id) on delete set null (place_id)
);

-- 구성원별 이동시간과 교통비
-- destination_id가 있으면 그 여행지 후보까지(2단계 비교), 비어 있으면 집합 장소까지(6단계)
create table public.member_routes (
  id                uuid primary key default gen_random_uuid(),
  trip_id           uuid not null,
  user_id           uuid not null,
  destination_id    uuid,
  mode              text not null check (mode in ('car', 'transit')),
  duration_minutes  int not null check (duration_minutes >= 0),
  cost              int check (cost >= 0),
  steps             jsonb not null default '[]',  -- 경로 상세 (예: 서울역 > 대전역 KTX)
  updated_at        timestamptz not null default now(),
  unique nulls not distinct (trip_id, user_id, destination_id, mode),
  foreign key (trip_id, user_id) references public.trip_members (trip_id, user_id) on delete cascade,
  foreign key (trip_id, destination_id) references public.destinations (trip_id, id) on delete cascade
);

-- 여행의 "확정된" 여행지, 숙소, 일정은 반드시 같은 여행 안의 것이어야 함
alter table public.trips
  add foreign key (id, destination_id) references public.destinations (trip_id, id)
    on delete set null (destination_id),
  add foreign key (id, accommodation_id) references public.accommodations (trip_id, id)
    on delete set null (accommodation_id),
  add foreign key (id, itinerary_id) references public.itineraries (trip_id, id)
    on delete set null (itinerary_id);

-- 자주 찾는 칸을 빠르게 찾기 위한 색인
create index on public.trip_members (user_id);
create index on public.places (trip_id, category);
create index on public.place_picks (trip_id, user_id);
create index on public.itinerary_items (itinerary_id, day, position);

-- ------------------------------------------------------------
-- 2. 권한 확인 함수 (private에 두면 브라우저에서 직접 부를 수 없음)
-- ------------------------------------------------------------
create schema if not exists private;

-- 내가 이 여행의 구성원인가?
create function private.is_member(p_trip_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = auth.uid());
$$;

-- 내가 이 여행을 편집할 수 있는가? (여행장, 함께 편집)
create function private.can_edit(p_trip_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = auth.uid() and role in ('owner', 'editor'));
$$;

-- 내가 이 여행의 여행장인가?
create function private.is_owner(p_trip_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = auth.uid() and role = 'owner');
$$;

-- 이 사람과 내가 같은 여행에 있는가? (프로필을 볼 수 있는지)
create function private.shares_trip(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trip_members me
    join public.trip_members other on other.trip_id = me.trip_id
    where me.user_id = auth.uid() and other.user_id = p_user_id);
$$;

-- ------------------------------------------------------------
-- 3. 자동으로 처리되는 일 (트리거)
-- ------------------------------------------------------------

-- 처음 로그인하면 프로필을 자동으로 만듦
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'user_name', ''),
      '여행자'),
    new.raw_user_meta_data ->> 'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- 이미 가입한 사용자가 있으면 프로필을 채움
insert into public.profiles (id, name, avatar_url)
select id,
       coalesce(nullif(raw_user_meta_data ->> 'name', ''),
                nullif(raw_user_meta_data ->> 'full_name', ''), '여행자'),
       raw_user_meta_data ->> 'avatar_url'
from auth.users
on conflict (id) do nothing;

-- 앞 단계가 바뀌면, 이미 진행한 뒤 단계를 "재검토 필요"로 바꿈
create function private.mark_later_steps() returns trigger
language plpgsql set search_path = '' as $$
declare
  changed_step int;  -- 이 단계보다 뒤에 있는 단계를 재검토
begin
  new.updated_at := now();
  if (new.start_date, new.end_date, new.headcount)
     is distinct from (old.start_date, old.end_date, old.headcount) then
    changed_step := 3;  -- 날짜와 인원은 숙소(4)부터 영향
  end if;
  if new.destination_id is distinct from old.destination_id then
    changed_step := 2;
  elsif new.accommodation_id is distinct from old.accommodation_id then
    changed_step := least(coalesce(changed_step, 4), 4);
  elsif new.itinerary_id is distinct from old.itinerary_id then
    changed_step := least(coalesce(changed_step, 5), 5);
  end if;
  if changed_step is not null then
    update public.trip_steps set status = 'needs_review'
    where trip_id = new.id and step > changed_step
      and status in ('in_progress', 'done');
  end if;
  return new;
end;
$$;

create trigger on_trip_changed
  before update on public.trips
  for each row execute function private.mark_later_steps();

-- ------------------------------------------------------------
-- 4. API 서버가 부르는 함수 (supabase.rpc('함수이름', {...}))
--    여러 표를 한꺼번에 바꿔야 하는 일을 묶어, 중간에 실패하면 전부 취소
-- ------------------------------------------------------------

-- 여행 만들기: 여행 + 여행장 등록 + 6단계 생성
create function private.create_trip(p_title text, p_start_date date, p_end_date date, p_headcount int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'UNAUTHENTICATED'; end if;
  insert into public.trips (title, start_date, end_date, headcount, created_by)
  values (p_title, p_start_date, p_end_date, p_headcount, auth.uid())
  returning id into new_id;
  insert into public.trip_members (trip_id, user_id, role) values (new_id, auth.uid(), 'owner');
  insert into public.trip_steps (trip_id, step, status)
  select new_id, s, case when s = 1 then 'in_progress' else 'not_started' end
  from generate_series(1, 6) as s;
  return new_id;
end;
$$;

-- 초대 링크 화면에 보여줄 정보 (로그인 전에도 볼 수 있음)
create function private.get_invite(p_code text)
returns table (title text, start_date date, end_date date, headcount int, member_count int, inviter_name text)
language sql stable security definer set search_path = '' as $$
  select t.title, t.start_date, t.end_date, t.headcount,
         (select count(*)::int from public.trip_members m where m.trip_id = t.id),
         p.name
  from public.trips t left join public.profiles p on p.id = t.created_by
  where t.invite_code = p_code;
$$;

-- 초대 참여: 이미 구성원이면 그대로 여행 id만 돌려줌
create function private.join_trip(p_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  t public.trips;
begin
  if auth.uid() is null then raise exception 'UNAUTHENTICATED'; end if;
  select * into t from public.trips where invite_code = p_code for update;
  if t.id is null then raise exception 'INVITE_NOT_FOUND'; end if;
  if exists (select 1 from public.trip_members where trip_id = t.id and user_id = auth.uid()) then
    return t.id;
  end if;
  if (select count(*) from public.trip_members where trip_id = t.id) >= t.headcount then
    raise exception 'TRIP_FULL';
  end if;
  insert into public.trip_members (trip_id, user_id) values (t.id, auth.uid());
  return t.id;
end;
$$;

-- 구성원 권한 바꾸기 (여행장만)
create function private.set_member_role(p_trip_id uuid, p_user_id uuid, p_role text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_owner(p_trip_id) then raise exception 'FORBIDDEN'; end if;
  if p_role is null or p_role not in ('editor', 'viewer') then raise exception 'INVALID_ROLE'; end if;
  update public.trip_members set role = p_role
  where trip_id = p_trip_id and user_id = p_user_id and role <> 'owner';
  if not found then raise exception 'MEMBER_NOT_FOUND'; end if;
end;
$$;

-- 바깥에서 부르는 입구
create function public.create_trip(p_title text, p_start_date date, p_end_date date, p_headcount int)
returns uuid language sql set search_path = '' as $$
  select private.create_trip(p_title, p_start_date, p_end_date, p_headcount);
$$;
create function public.get_invite(p_code text)
returns table (title text, start_date date, end_date date, headcount int, member_count int, inviter_name text)
language sql stable set search_path = '' as $$ select * from private.get_invite(p_code); $$;
create function public.join_trip(p_code text)
returns uuid language sql set search_path = '' as $$ select private.join_trip(p_code); $$;
create function public.set_member_role(p_trip_id uuid, p_user_id uuid, p_role text)
returns void language sql set search_path = '' as $$
  select private.set_member_role(p_trip_id, p_user_id, p_role);
$$;

-- 일정의 방문 순서를 통째로 저장 (순서 변경, 추가, 삭제 모두 이것 하나로)
create function public.replace_itinerary_items(p_itinerary_id uuid, p_items jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  v_trip_id uuid;
begin
  select trip_id into v_trip_id from public.itineraries where id = p_itinerary_id for update;
  if v_trip_id is null then raise exception 'ITINERARY_NOT_FOUND'; end if;
  delete from public.itinerary_items where itinerary_id = p_itinerary_id;
  insert into public.itinerary_items
    (id, trip_id, itinerary_id, day, position, kind, place_id, title, start_time,
     duration_minutes, travel_mode, travel_minutes, memo, visit_status)
  select coalesce(i.id, gen_random_uuid()), v_trip_id, p_itinerary_id, i.day, i.position,
         coalesce(i.kind, 'place'), i.place_id, i.title, i.start_time,
         i.duration_minutes, i.travel_mode, i.travel_minutes, i.memo, coalesce(i.visit_status, 'planned')
  from jsonb_to_recordset(p_items) as i (
    id uuid, day int, position int, kind text, place_id uuid, title text, start_time time,
    duration_minutes int, travel_mode text, travel_minutes int, memo text, visit_status text);
end;
$$;

-- AI가 만든 A/B/C 일정을 한 번에 저장하고 version을 돌려줌
create function public.save_itineraries(p_trip_id uuid, p_plans jsonb)
returns int language plpgsql set search_path = '' as $$
declare
  v_version int;
  plan jsonb;
  new_id uuid;
begin
  -- 동시에 두 번 생성해도 version이 겹치지 않도록 여행을 잠금
  perform 1 from public.trips where id = p_trip_id for update;
  if not found then raise exception 'FORBIDDEN'; end if;
  select coalesce(max(version), 0) + 1 into v_version from public.itineraries where trip_id = p_trip_id;
  for plan in select * from jsonb_array_elements(p_plans) loop
    insert into public.itineraries
      (trip_id, version, label, title, summary, cost_transport, cost_stay, cost_food, cost_activity)
    values (p_trip_id, v_version, plan ->> 'label', plan ->> 'title', plan ->> 'summary',
      coalesce((plan ->> 'cost_transport')::int, 0), coalesce((plan ->> 'cost_stay')::int, 0),
      coalesce((plan ->> 'cost_food')::int, 0), coalesce((plan ->> 'cost_activity')::int, 0))
    returning id into new_id;
    perform public.replace_itinerary_items(new_id, plan -> 'items');
  end loop;
  return v_version;
end;
$$;

-- ------------------------------------------------------------
-- 5. 접근 권한
--    (1) 모두 막고 (2) 로그인한 사람에게 필요한 동작만 열고 (3) RLS로 "어느 줄"인지 제한
-- ------------------------------------------------------------
revoke all on public.profiles, public.trips, public.trip_members, public.trip_steps,
  public.destinations, public.destination_votes, public.places, public.place_picks,
  public.accommodations, public.accommodation_votes, public.itineraries,
  public.itinerary_items, public.member_routes
  from anon, authenticated;

grant all on public.profiles, public.trips, public.trip_members, public.trip_steps,
  public.destinations, public.destination_votes, public.places, public.place_picks,
  public.accommodations, public.accommodation_votes, public.itineraries,
  public.itinerary_items, public.member_routes
  to service_role;

grant select on public.profiles, public.trips, public.trip_members, public.trip_steps to authenticated;
grant update (name, avatar_url) on public.profiles to authenticated;
-- invite_code와 created_by는 바꿀 수 없음
grant update (title, start_date, end_date, headcount, destination_id, accommodation_id, itinerary_id,
  transport_mode, meeting_place, meeting_lat, meeting_lng, meeting_at) on public.trips to authenticated;
grant delete on public.trips to authenticated;
-- role은 여기서 바꿀 수 없음 (set_member_role 함수로만)
grant update (departure_place, departure_lat, departure_lng, preferred_mode, preferences, budget,
  is_driver, car_seats) on public.trip_members to authenticated;
grant delete on public.trip_members to authenticated;
grant update (status) on public.trip_steps to authenticated;
grant select, insert, update, delete on public.destinations, public.destination_votes, public.places,
  public.place_picks, public.accommodations, public.accommodation_votes, public.itineraries,
  public.itinerary_items, public.member_routes to authenticated;

revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_member(uuid), private.can_edit(uuid), private.is_owner(uuid),
  private.shares_trip(uuid), private.create_trip(text, date, date, int), private.join_trip(text),
  private.set_member_role(uuid, uuid, text) to authenticated;
grant execute on function private.get_invite(text) to anon, authenticated;

revoke execute on function public.create_trip(text, date, date, int), public.get_invite(text),
  public.join_trip(text), public.set_member_role(uuid, uuid, text),
  public.replace_itinerary_items(uuid, jsonb), public.save_itineraries(uuid, jsonb)
  from public, anon;
grant execute on function public.create_trip(text, date, date, int), public.get_invite(text),
  public.join_trip(text), public.set_member_role(uuid, uuid, text),
  public.replace_itinerary_items(uuid, jsonb), public.save_itineraries(uuid, jsonb)
  to authenticated;
grant execute on function public.get_invite(text) to anon;

-- RLS 켜기
alter table public.profiles            enable row level security;
alter table public.trips               enable row level security;
alter table public.trip_members        enable row level security;
alter table public.trip_steps          enable row level security;
alter table public.destinations        enable row level security;
alter table public.destination_votes   enable row level security;
alter table public.places              enable row level security;
alter table public.place_picks         enable row level security;
alter table public.accommodations      enable row level security;
alter table public.accommodation_votes enable row level security;
alter table public.itineraries         enable row level security;
alter table public.itinerary_items     enable row level security;
alter table public.member_routes       enable row level security;

-- 프로필: 나와 같은 여행을 하는 사람만 보기, 수정은 내 것만
create policy "프로필 보기" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_trip(id));
create policy "내 프로필 수정" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- 여행: 구성원만 보기, 편집 권한이 있으면 수정, 여행장만 삭제
create policy "여행 보기" on public.trips for select to authenticated using (private.is_member(id));
create policy "여행 수정" on public.trips for update to authenticated
  using (private.can_edit(id)) with check (private.can_edit(id));
create policy "여행 삭제" on public.trips for delete to authenticated using (private.is_owner(id));

-- 구성원: 내 조건은 내가 수정, 내보내기는 여행장, 나가기는 본인 (여행장은 나갈 수 없음)
create policy "구성원 보기" on public.trip_members for select to authenticated
  using (private.is_member(trip_id));
create policy "내 조건 수정" on public.trip_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "나가기와 내보내기" on public.trip_members for delete to authenticated
  using (role <> 'owner' and (user_id = (select auth.uid()) or private.is_owner(trip_id)));

-- 단계 상태
create policy "단계 보기" on public.trip_steps for select to authenticated using (private.is_member(trip_id));
create policy "단계 수정" on public.trip_steps for update to authenticated
  using (private.can_edit(trip_id)) with check (private.can_edit(trip_id));

-- 여행지 후보
create policy "여행지 보기" on public.destinations for select to authenticated using (private.is_member(trip_id));
create policy "여행지 추가" on public.destinations for insert to authenticated
  with check (private.can_edit(trip_id) and added_by = (select auth.uid()));
create policy "여행지 수정" on public.destinations for update to authenticated
  using (private.can_edit(trip_id)) with check (private.can_edit(trip_id));
create policy "여행지 삭제" on public.destinations for delete to authenticated using (private.can_edit(trip_id));

-- 장소
create policy "장소 보기" on public.places for select to authenticated using (private.is_member(trip_id));
create policy "장소 추가" on public.places for insert to authenticated
  with check (private.can_edit(trip_id) and added_by = (select auth.uid()));
create policy "장소 수정" on public.places for update to authenticated
  using (private.can_edit(trip_id)) with check (private.can_edit(trip_id));
create policy "장소 삭제" on public.places for delete to authenticated using (private.can_edit(trip_id));

-- 숙소
create policy "숙소 보기" on public.accommodations for select to authenticated using (private.is_member(trip_id));
create policy "숙소 추가" on public.accommodations for insert to authenticated
  with check (private.can_edit(trip_id) and added_by = (select auth.uid()));
create policy "숙소 수정" on public.accommodations for update to authenticated
  using (private.can_edit(trip_id)) with check (private.can_edit(trip_id));
create policy "숙소 삭제" on public.accommodations for delete to authenticated using (private.can_edit(trip_id));

-- 투표와 장소 선택: 결과는 구성원 모두 보기, 쓰기는 내 표만
create policy "여행지 투표 보기" on public.destination_votes for select to authenticated
  using (private.is_member(trip_id));
create policy "여행지 내 투표" on public.destination_votes for all to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id))
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));
create policy "장소 선택 보기" on public.place_picks for select to authenticated
  using (private.is_member(trip_id));
create policy "장소 내 선택" on public.place_picks for all to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id))
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));
create policy "숙소 투표 보기" on public.accommodation_votes for select to authenticated
  using (private.is_member(trip_id));
create policy "숙소 내 투표" on public.accommodation_votes for all to authenticated
  using (user_id = (select auth.uid()) and private.is_member(trip_id))
  with check (user_id = (select auth.uid()) and private.is_member(trip_id));

-- 일정
create policy "일정안 보기" on public.itineraries for select to authenticated using (private.is_member(trip_id));
create policy "일정안 편집" on public.itineraries for all to authenticated
  using (private.can_edit(trip_id)) with check (private.can_edit(trip_id));
create policy "방문 순서 보기" on public.itinerary_items for select to authenticated using (private.is_member(trip_id));
create policy "방문 순서 편집" on public.itinerary_items for all to authenticated
  using (private.can_edit(trip_id)) with check (private.can_edit(trip_id));

-- 이동 경로
create policy "경로 보기" on public.member_routes for select to authenticated using (private.is_member(trip_id));
create policy "경로 저장" on public.member_routes for all to authenticated
  using (private.can_edit(trip_id)) with check (private.can_edit(trip_id));

commit;
