alter table public.recode_events
  add column if not exists social_links jsonb not null default '{}'::jsonb;
alter table public.recode_events
  drop constraint if exists recode_events_social_links_object_check;
alter table public.recode_events
  add constraint recode_events_social_links_object_check
  check (jsonb_typeof(social_links) = 'object');
comment on column public.recode_events.social_links is
  'Public social profile URLs configured by Recode administrators; unset platforms are omitted from the public website.';
