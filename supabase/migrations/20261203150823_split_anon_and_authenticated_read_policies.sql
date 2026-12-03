DROP POLICY IF EXISTS "Public and admins view Recode events" ON public.recode_events;
CREATE POLICY "Public can view active Recode event" ON public.recode_events FOR SELECT TO anon USING(registration_open=true);
CREATE POLICY "Authenticated can view Recode events" ON public.recode_events FOR SELECT TO authenticated USING(registration_open=true OR is_recode_admin());

DROP POLICY IF EXISTS "Public and admins view skills" ON public.recode_skill_options;
CREATE POLICY "Public can view active skills" ON public.recode_skill_options FOR SELECT TO anon USING(active=true);
CREATE POLICY "Authenticated can view skills" ON public.recode_skill_options FOR SELECT TO authenticated USING(active=true OR is_recode_admin());

DROP POLICY IF EXISTS "Public and admins view learning groups" ON public.recode_learning_groups;
CREATE POLICY "Public can view learning groups" ON public.recode_learning_groups FOR SELECT TO anon USING(true);
CREATE POLICY "Authenticated can view learning groups" ON public.recode_learning_groups FOR SELECT TO authenticated USING(true);

DROP POLICY IF EXISTS "Public and admins view Recode speakers" ON public.recode_speakers;
CREATE POLICY "Public can view published Recode speakers" ON public.recode_speakers FOR SELECT TO anon USING(published=true);
CREATE POLICY "Authenticated can view Recode speakers" ON public.recode_speakers FOR SELECT TO authenticated USING(published=true OR is_recode_admin());

DROP POLICY IF EXISTS "Public and admins view Recode programme" ON public.recode_programme_items;
CREATE POLICY "Public can view published Recode programme" ON public.recode_programme_items FOR SELECT TO anon USING(published=true);
CREATE POLICY "Authenticated can view Recode programme" ON public.recode_programme_items FOR SELECT TO authenticated USING(published=true OR is_recode_admin());

REVOKE EXECUTE ON FUNCTION public.is_recode_admin() FROM anon;
