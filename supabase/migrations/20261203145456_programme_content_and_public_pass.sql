ALTER TABLE public.recode_events ADD COLUMN IF NOT EXISTS description text,ADD COLUMN IF NOT EXISTS venue_address text,ADD COLUMN IF NOT EXISTS registration_deadline timestamptz;
CREATE TABLE IF NOT EXISTS public.recode_speakers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),event_id uuid NOT NULL REFERENCES public.recode_events(id) ON DELETE CASCADE,
 full_name text NOT NULL CHECK(length(trim(full_name)) BETWEEN 2 AND 120),title text,bio text,photo_path text,
 sort_order integer NOT NULL DEFAULT 0,published boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.recode_programme_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),event_id uuid NOT NULL REFERENCES public.recode_events(id) ON DELETE CASCADE,
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 2 AND 160),description text,starts_at timestamptz,ends_at timestamptz,location text,
 sort_order integer NOT NULL DEFAULT 0,published boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(ends_at IS NULL OR starts_at IS NULL OR ends_at>starts_at)
);
ALTER TABLE public.recode_speakers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recode_programme_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view published Recode speakers" ON public.recode_speakers FOR SELECT TO anon,authenticated USING(published=true OR is_recode_admin());
CREATE POLICY "Admins manage Recode speakers" ON public.recode_speakers FOR ALL TO authenticated USING(is_recode_admin()) WITH CHECK(is_recode_admin());
CREATE POLICY "Public can view published Recode programme" ON public.recode_programme_items FOR SELECT TO anon,authenticated USING(published=true OR is_recode_admin());
CREATE POLICY "Admins manage Recode programme" ON public.recode_programme_items FOR ALL TO authenticated USING(is_recode_admin()) WITH CHECK(is_recode_admin());
GRANT SELECT ON public.recode_speakers,public.recode_programme_items TO anon,authenticated;
GRANT INSERT,UPDATE,DELETE ON public.recode_speakers,public.recode_programme_items TO authenticated;
CREATE INDEX IF NOT EXISTS recode_speakers_event_sort_idx ON public.recode_speakers(event_id,sort_order);
CREATE INDEX IF NOT EXISTS recode_programme_event_sort_idx ON public.recode_programme_items(event_id,sort_order);

CREATE OR REPLACE FUNCTION public.get_recode_pass(p_token uuid)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=public,pg_temp
AS $$
 SELECT jsonb_build_object('success',true,'participant',jsonb_build_object(
  'full_name',p.full_name,'registration_code',p.registration_code,'qr_token',p.qr_token,
  'event_name',e.name,'starts_at',e.starts_at,'venue',e.venue,'venue_address',e.venue_address
 ))
 FROM public.recode_participants p JOIN public.recode_events e ON e.id=p.event_id
 WHERE p.qr_token=p_token AND p.registration_status='confirmed' LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_recode_pass(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_recode_pass(uuid) TO anon,authenticated;
