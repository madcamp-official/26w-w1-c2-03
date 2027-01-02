begin;

alter table public.places
  add column if not exists social_popularity jsonb;

alter table public.places
  add constraint places_social_popularity_object_check
  check (
    social_popularity is null
    or (
      jsonb_typeof(social_popularity) = 'object'
      and social_popularity->>'verified' = 'true'
    )
  );

comment on column public.places.social_popularity is
  '서버가 공식 Instagram 공개 해시태그 API에서 검증해 저장한 SNS 화제성 근거.';

commit;
