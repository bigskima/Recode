drop policy if exists "Public can view published Recode partners" on public.recode_partners;
create policy "Public can view published Recode partners"
 on public.recode_partners for select to anon
 using (published = true and (show_on_site = true or show_on_flyer = true));
drop policy if exists "Authenticated can view Recode partners" on public.recode_partners;
create policy "Authenticated can view Recode partners"
 on public.recode_partners for select to authenticated
 using (((published = true and (show_on_site = true or show_on_flyer = true))) or public.is_recode_admin());