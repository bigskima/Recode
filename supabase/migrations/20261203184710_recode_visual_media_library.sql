create table if not exists public.recode_event_media (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.recode_events(id) on delete cascade,
  title text not null check (length(btrim(title)) between 2 and 120),
  alt_text text not null check (length(btrim(alt_text)) between 2 and 180),
  description text,
  image_path text not null,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recode_event_media_public_order_idx
  on public.recode_event_media (event_id, published, sort_order, created_at desc);
alter table public.recode_event_media enable row level security;
create policy "Public can view published Recode event media"
  on public.recode_event_media for select to anon
  using (published = true);
create policy "Authenticated can view Recode event media"
  on public.recode_event_media for select to authenticated
  using (published = true or public.is_recode_admin());
create policy "Admins insert Recode event media"
  on public.recode_event_media for insert to authenticated
  with check (public.is_recode_admin());
create policy "Admins update Recode event media"
  on public.recode_event_media for update to authenticated
  using (public.is_recode_admin()) with check (public.is_recode_admin());
create policy "Admins delete Recode event media"
  on public.recode_event_media for delete to authenticated
  using (public.is_recode_admin());
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recode-event-media', 'recode-event-media', true, 8388608,
  array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
create policy "Public can view Recode event media files"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'recode-event-media');
create policy "Admins manage Recode event media files"
  on storage.objects for all to authenticated
  using (bucket_id = 'recode-event-media' and public.is_recode_admin())
  with check (bucket_id = 'recode-event-media' and public.is_recode_admin());