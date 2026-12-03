-- Recode 1.0 database foundation
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS public.recode_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 slug text NOT NULL UNIQUE,
 name text NOT NULL,
 edition text NOT NULL DEFAULT '1.0',
 starts_at timestamptz NOT NULL,
 timezone text NOT NULL DEFAULT 'Africa/Lagos',
 venue text,
 registration_open boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recode_skill_options (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL UNIQUE,
 category text NOT NULL DEFAULT 'Technology',
 sort_order integer NOT NULL DEFAULT 0,
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recode_participants (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 event_id uuid NOT NULL REFERENCES public.recode_events(id) ON DELETE RESTRICT,
 registration_code text NOT NULL UNIQUE DEFAULT ('RC1-' || upper(substr(encode(extensions.gen_random_bytes(6),'hex'),1,10))),
 qr_token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 full_name text NOT NULL,
 email text NOT NULL,
 phone text NOT NULL,
 department text NOT NULL,
 institution text,
 skill_level text NOT NULL CHECK (skill_level IN ('Beginner','Some experience','Intermediate','Advanced')),
 primary_skill_id uuid REFERENCES public.recode_skill_options(id),
 other_skill_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
 expectations text NOT NULL,
 photo_path text,
 flyer_path text,
 registration_status text NOT NULL DEFAULT 'confirmed' CHECK (registration_status IN ('pending','confirmed','cancelled')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(event_id,email),
 UNIQUE(event_id,phone)
);

CREATE TABLE IF NOT EXISTS public.recode_participant_interests (
 participant_id uuid NOT NULL REFERENCES public.recode_participants(id) ON DELETE CASCADE,
 skill_id uuid NOT NULL REFERENCES public.recode_skill_options(id) ON DELETE RESTRICT,
 is_primary boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(participant_id,skill_id)
);

CREATE TABLE IF NOT EXISTS public.recode_learning_groups (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 event_id uuid NOT NULL REFERENCES public.recode_events(id) ON DELETE RESTRICT,
 name text NOT NULL,
 skill_id uuid REFERENCES public.recode_skill_options(id),
 description text,
 capacity integer CHECK (capacity IS NULL OR capacity > 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(event_id,name)
);

CREATE TABLE IF NOT EXISTS public.recode_group_members (
 group_id uuid NOT NULL REFERENCES public.recode_learning_groups(id) ON DELETE CASCADE,
 participant_id uuid NOT NULL UNIQUE REFERENCES public.recode_participants(id) ON DELETE CASCADE,
 assigned_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(group_id,participant_id)
);

CREATE TABLE IF NOT EXISTS public.recode_attendance (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 event_id uuid NOT NULL REFERENCES public.recode_events(id) ON DELETE RESTRICT,
 participant_id uuid NOT NULL REFERENCES public.recode_participants(id) ON DELETE CASCADE,
 checked_in_at timestamptz NOT NULL DEFAULT now(),
 checked_in_by uuid REFERENCES auth.users(id),
 checkin_method text NOT NULL DEFAULT 'qr' CHECK (checkin_method IN ('qr','manual')),
 notes text,
 UNIQUE(event_id,participant_id)
);

CREATE TABLE IF NOT EXISTS public.recode_admins (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 email text NOT NULL UNIQUE,
 role text NOT NULL DEFAULT 'organizer' CHECK (role IN ('owner','organizer','checkin')),
 created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS recode_participants_event_created_idx ON public.recode_participants(event_id,created_at DESC);
CREATE INDEX IF NOT EXISTS recode_participants_department_idx ON public.recode_participants(department);
CREATE INDEX IF NOT EXISTS recode_interests_skill_idx ON public.recode_participant_interests(skill_id);
CREATE INDEX IF NOT EXISTS recode_attendance_event_checked_idx ON public.recode_attendance(event_id,checked_in_at DESC);
CREATE INDEX IF NOT EXISTS recode_learning_groups_skill_idx ON public.recode_learning_groups(skill_id);

CREATE OR REPLACE FUNCTION public.is_recode_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
 SELECT EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=(SELECT auth.uid()));
$function$;

ALTER TABLE public.recode_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recode_skill_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recode_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recode_participant_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recode_learning_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recode_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recode_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recode_admins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active Recode event" ON public.recode_events FOR SELECT TO anon,authenticated USING (registration_open=true OR is_recode_admin());
CREATE POLICY "Admins manage Recode events" ON public.recode_events FOR ALL TO authenticated USING (is_recode_admin()) WITH CHECK (is_recode_admin());
CREATE POLICY "Public can view active skills" ON public.recode_skill_options FOR SELECT TO anon,authenticated USING (active=true OR is_recode_admin());
CREATE POLICY "Admins manage skills" ON public.recode_skill_options FOR ALL TO authenticated USING (is_recode_admin()) WITH CHECK (is_recode_admin());
CREATE POLICY "Public can register participants" ON public.recode_participants FOR INSERT TO anon,authenticated WITH CHECK (true);
CREATE POLICY "Admins view participants" ON public.recode_participants FOR SELECT TO authenticated USING (is_recode_admin());
CREATE POLICY "Admins update participants" ON public.recode_participants FOR UPDATE TO authenticated USING (is_recode_admin()) WITH CHECK (is_recode_admin());
CREATE POLICY "Admins delete participants" ON public.recode_participants FOR DELETE TO authenticated USING (is_recode_admin());
CREATE POLICY "Public can submit participant interests" ON public.recode_participant_interests FOR INSERT TO anon,authenticated WITH CHECK (EXISTS(SELECT 1 FROM public.recode_participants p WHERE p.id=participant_id));
CREATE POLICY "Admins view interests" ON public.recode_participant_interests FOR SELECT TO authenticated USING (is_recode_admin());
CREATE POLICY "Admins manage interests" ON public.recode_participant_interests FOR ALL TO authenticated USING (is_recode_admin()) WITH CHECK (is_recode_admin());
CREATE POLICY "Public can view learning groups" ON public.recode_learning_groups FOR SELECT TO anon,authenticated USING (true);
CREATE POLICY "Admins manage learning groups" ON public.recode_learning_groups FOR ALL TO authenticated USING (is_recode_admin()) WITH CHECK (is_recode_admin());
CREATE POLICY "Public can view group membership" ON public.recode_group_members FOR SELECT TO authenticated USING (is_recode_admin());
CREATE POLICY "Admins manage group membership" ON public.recode_group_members FOR ALL TO authenticated USING (is_recode_admin()) WITH CHECK (is_recode_admin());
CREATE POLICY "Admins manage attendance" ON public.recode_attendance FOR ALL TO authenticated USING (is_recode_admin()) WITH CHECK (is_recode_admin());
CREATE POLICY "Admins view admin roster" ON public.recode_admins FOR SELECT TO authenticated USING (is_recode_admin());
CREATE POLICY "Owners manage admin roster" ON public.recode_admins FOR ALL TO authenticated USING (EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=(SELECT auth.uid()) AND a.role='owner')) WITH CHECK (EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=(SELECT auth.uid()) AND a.role='owner'));

GRANT USAGE ON SCHEMA public TO anon,authenticated;
GRANT SELECT ON public.recode_events,public.recode_skill_options,public.recode_learning_groups TO anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT INSERT ON public.recode_participants,public.recode_participant_interests TO anon;
GRANT EXECUTE ON FUNCTION public.is_recode_admin() TO anon,authenticated;

INSERT INTO public.recode_events(slug,name,edition,starts_at,timezone,registration_open)
VALUES('recode-1-0','Recode','1.0','2026-12-11 08:00:00+00','Africa/Lagos',true)
ON CONFLICT(slug) DO NOTHING;

INSERT INTO public.recode_skill_options(name,category,sort_order) VALUES
('Web Development','Development',1),('Mobile App Development','Development',2),
('UI/UX Design','Design',3),('Graphic Design','Design',4),
('Artificial Intelligence','Emerging Tech',5),('Data Analysis','Data',6),
('Cybersecurity','Security',7),('Cloud Computing','Infrastructure',8),
('Digital Marketing','Business',9),('Product Management','Business',10),('Other','Other',99)
ON CONFLICT(name) DO NOTHING;

INSERT INTO public.recode_admins(user_id,email,role)
SELECT id,email,'owner' FROM auth.users WHERE lower(email)='emelieokonkwo16@gmail.com'
ON CONFLICT(user_id) DO NOTHING;

INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES
('recode-profile-photos','recode-profile-photos',true,5242880,ARRAY['image/jpeg','image/png','image/webp']),
('recode-flyers','recode-flyers',true,10485760,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT(id) DO NOTHING;

CREATE POLICY "Admins manage profile photos" ON storage.objects FOR ALL TO authenticated
USING (bucket_id IN ('recode-profile-photos','recode-flyers') AND public.is_recode_admin())
WITH CHECK (bucket_id IN ('recode-profile-photos','recode-flyers') AND public.is_recode_admin());
CREATE POLICY "Participants upload profile photos" ON storage.objects FOR INSERT TO anon,authenticated
WITH CHECK (bucket_id='recode-profile-photos');
