DROP POLICY IF EXISTS "Public can view active Recode event" ON public.recode_events;
DROP POLICY IF EXISTS "Admins view Recode events" ON public.recode_events;
CREATE POLICY "Public and admins view Recode events" ON public.recode_events FOR SELECT TO anon,authenticated USING(registration_open=true OR is_recode_admin());

DROP POLICY IF EXISTS "Public can view active skills" ON public.recode_skill_options;
DROP POLICY IF EXISTS "Admins view all skills" ON public.recode_skill_options;
CREATE POLICY "Public and admins view skills" ON public.recode_skill_options FOR SELECT TO anon,authenticated USING(active=true OR is_recode_admin());

DROP POLICY IF EXISTS "Public can view learning groups" ON public.recode_learning_groups;
DROP POLICY IF EXISTS "Admins view learning groups" ON public.recode_learning_groups;
CREATE POLICY "Public and admins view learning groups" ON public.recode_learning_groups FOR SELECT TO anon,authenticated USING(true);

DROP POLICY IF EXISTS "Public can view published Recode speakers" ON public.recode_speakers;
DROP POLICY IF EXISTS "Admins view all Recode speakers" ON public.recode_speakers;
CREATE POLICY "Public and admins view Recode speakers" ON public.recode_speakers FOR SELECT TO anon,authenticated USING(published=true OR is_recode_admin());

DROP POLICY IF EXISTS "Public can view published Recode programme" ON public.recode_programme_items;
DROP POLICY IF EXISTS "Admins view all Recode programme" ON public.recode_programme_items;
CREATE POLICY "Public and admins view Recode programme" ON public.recode_programme_items FOR SELECT TO anon,authenticated USING(published=true OR is_recode_admin());
