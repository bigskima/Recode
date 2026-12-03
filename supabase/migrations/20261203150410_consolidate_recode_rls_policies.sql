-- Consolidate overlapping public/admin RLS policies and index group-member lookups.
DROP POLICY IF EXISTS "Admins manage Recode events" ON public.recode_events;
DROP POLICY IF EXISTS "Public can view active Recode event" ON public.recode_events;
CREATE POLICY "Public can view active Recode event" ON public.recode_events FOR SELECT TO anon USING(registration_open=true);
CREATE POLICY "Admins view Recode events" ON public.recode_events FOR SELECT TO authenticated USING(is_recode_admin());
CREATE POLICY "Admins insert Recode events" ON public.recode_events FOR INSERT TO authenticated WITH CHECK(is_recode_admin());
CREATE POLICY "Admins update Recode events" ON public.recode_events FOR UPDATE TO authenticated USING(is_recode_admin()) WITH CHECK(is_recode_admin());
CREATE POLICY "Admins delete Recode events" ON public.recode_events FOR DELETE TO authenticated USING(is_recode_admin());

DROP POLICY IF EXISTS "Admins manage skills" ON public.recode_skill_options;
DROP POLICY IF EXISTS "Public can view active skills" ON public.recode_skill_options;
CREATE POLICY "Public can view active skills" ON public.recode_skill_options FOR SELECT TO anon USING(active=true);
CREATE POLICY "Admins view all skills" ON public.recode_skill_options FOR SELECT TO authenticated USING(is_recode_admin());
CREATE POLICY "Admins insert skills" ON public.recode_skill_options FOR INSERT TO authenticated WITH CHECK(is_recode_admin());
CREATE POLICY "Admins update skills" ON public.recode_skill_options FOR UPDATE TO authenticated USING(is_recode_admin()) WITH CHECK(is_recode_admin());
CREATE POLICY "Admins delete skills" ON public.recode_skill_options FOR DELETE TO authenticated USING(is_recode_admin());

DROP POLICY IF EXISTS "Admins manage learning groups" ON public.recode_learning_groups;
DROP POLICY IF EXISTS "Public can view learning groups" ON public.recode_learning_groups;
CREATE POLICY "Public can view learning groups" ON public.recode_learning_groups FOR SELECT TO anon USING(true);
CREATE POLICY "Admins view learning groups" ON public.recode_learning_groups FOR SELECT TO authenticated USING(is_recode_admin());
CREATE POLICY "Admins insert learning groups" ON public.recode_learning_groups FOR INSERT TO authenticated WITH CHECK(is_recode_admin());
CREATE POLICY "Admins update learning groups" ON public.recode_learning_groups FOR UPDATE TO authenticated USING(is_recode_admin()) WITH CHECK(is_recode_admin());
CREATE POLICY "Admins delete learning groups" ON public.recode_learning_groups FOR DELETE TO authenticated USING(is_recode_admin());

DROP POLICY IF EXISTS "Public can view group membership" ON public.recode_group_members;
DROP POLICY IF EXISTS "Admins view interests" ON public.recode_participant_interests;

DROP POLICY IF EXISTS "Admins manage Recode speakers" ON public.recode_speakers;
DROP POLICY IF EXISTS "Public can view published Recode speakers" ON public.recode_speakers;
CREATE POLICY "Public can view published Recode speakers" ON public.recode_speakers FOR SELECT TO anon USING(published=true);
CREATE POLICY "Admins view all Recode speakers" ON public.recode_speakers FOR SELECT TO authenticated USING(is_recode_admin());
CREATE POLICY "Admins insert Recode speakers" ON public.recode_speakers FOR INSERT TO authenticated WITH CHECK(is_recode_admin());
CREATE POLICY "Admins update Recode speakers" ON public.recode_speakers FOR UPDATE TO authenticated USING(is_recode_admin()) WITH CHECK(is_recode_admin());
CREATE POLICY "Admins delete Recode speakers" ON public.recode_speakers FOR DELETE TO authenticated USING(is_recode_admin());

DROP POLICY IF EXISTS "Admins manage Recode programme" ON public.recode_programme_items;
DROP POLICY IF EXISTS "Public can view published Recode programme" ON public.recode_programme_items;
CREATE POLICY "Public can view published Recode programme" ON public.recode_programme_items FOR SELECT TO anon USING(published=true);
CREATE POLICY "Admins view all Recode programme" ON public.recode_programme_items FOR SELECT TO authenticated USING(is_recode_admin());
CREATE POLICY "Admins insert Recode programme" ON public.recode_programme_items FOR INSERT TO authenticated WITH CHECK(is_recode_admin());
CREATE POLICY "Admins update Recode programme" ON public.recode_programme_items FOR UPDATE TO authenticated USING(is_recode_admin()) WITH CHECK(is_recode_admin());
CREATE POLICY "Admins delete Recode programme" ON public.recode_programme_items FOR DELETE TO authenticated USING(is_recode_admin());

DROP POLICY IF EXISTS "Owners manage admin roster" ON public.recode_admins;
CREATE POLICY "Owners insert admin roster" ON public.recode_admins FOR INSERT TO authenticated WITH CHECK(EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=(SELECT auth.uid()) AND a.role='owner'));
CREATE POLICY "Owners update admin roster" ON public.recode_admins FOR UPDATE TO authenticated USING(EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=(SELECT auth.uid()) AND a.role='owner')) WITH CHECK(EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=(SELECT auth.uid()) AND a.role='owner'));
CREATE POLICY "Owners delete admin roster" ON public.recode_admins FOR DELETE TO authenticated USING(EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=(SELECT auth.uid()) AND a.role='owner'));

CREATE INDEX IF NOT EXISTS recode_group_members_participant_idx ON public.recode_group_members(participant_id);
