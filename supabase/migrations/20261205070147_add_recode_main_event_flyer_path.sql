alter table public.recode_events add column if not exists main_flyer_path text;

comment on column public.recode_events.main_flyer_path is 'Storage path for the public RECODE main event flyer in recode-event-media.';
