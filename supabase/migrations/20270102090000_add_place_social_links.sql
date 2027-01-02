begin;

create table public.place_social_links (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips (id) on delete cascade,
  place_id    uuid not null,
  url         text not null
              check (
                char_length(url) between 1 and 1000
                and url ~* '^https://(www[.])?instagram[.]com/(p|reel|tv)/[A-Za-z0-9_-]+/?$'
              ),
  added_by    uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  foreign key (trip_id, place_id) references public.places (trip_id, id) on delete cascade,
  unique (place_id, url)
);

create index place_social_links_trip_place_created_idx
  on public.place_social_links (trip_id, place_id, created_at desc);

revoke all on public.place_social_links from anon, authenticated;
grant all on public.place_social_links to service_role;
grant select, insert, delete on public.place_social_links to authenticated;

alter table public.place_social_links enable row level security;

create policy "장소 SNS 링크 보기"
  on public.place_social_links for select to authenticated
  using (private.is_member(trip_id));

create policy "장소 SNS 링크 추가"
  on public.place_social_links for insert to authenticated
  with check (private.can_edit(trip_id) and added_by = (select auth.uid()));

create policy "장소 SNS 링크 삭제"
  on public.place_social_links for delete to authenticated
  using (private.can_edit(trip_id));

commit;
