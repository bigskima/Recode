create table if not exists public.recode_partners (
 id uuid primary key default gen_random_uuid(),
 event_id uuid not null references public.recode_events(id) on delete cascade,
 partner_type text not null default 'brand' check(partner_type in ('brand','individual','community')),
 name text not null check(length(btrim(name)) between 2 and 120),
 tagline text, description text, logo_path text, website_url text, learning_url text, referral_label text,
 sponsor_tier text not null default 'community' check(sponsor_tier in ('lead','gold','supporting','community','learning')),
 show_on_site boolean not null default true, show_on_flyer boolean not null default false,
 published boolean not null default false, sort_order integer not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists recode_partners_public_order_idx on public.recode_partners(event_id,published,show_on_site,sort_order);
alter table public.recode_partners enable row level security;
grant select on public.recode_partners to anon,authenticated;
grant insert,update,delete on public.recode_partners to authenticated;
create policy "Public can view published Recode partners" on public.recode_partners for select to anon using(published=true and show_on_site=true);
create policy "Authenticated can view Recode partners" on public.recode_partners for select to authenticated using((published=true and show_on_site=true) or public.is_recode_admin());
create policy "Admins insert Recode partners" on public.recode_partners for insert to authenticated with check(public.is_recode_admin());
create policy "Admins update Recode partners" on public.recode_partners for update to authenticated using(public.is_recode_admin()) with check(public.is_recode_admin());
create policy "Admins delete Recode partners" on public.recode_partners for delete to authenticated using(public.is_recode_admin());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('recode-partner-logos','recode-partner-logos',true,5242880,array['image/jpeg','image/png','image/webp','image/svg+xml']) on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "Public can view Recode partner logos" on storage.objects for select to anon,authenticated using(bucket_id='recode-partner-logos');
create policy "Admins manage Recode partner logos" on storage.objects for all to authenticated using(bucket_id='recode-partner-logos' and public.is_recode_admin()) with check(bucket_id='recode-partner-logos' and public.is_recode_admin());