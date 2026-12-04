-- Three independently tracked attendance days for RECODE 1.0.
CREATE TABLE public.recode_event_days (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 event_id uuid NOT NULL REFERENCES public.recode_events(id) ON DELETE RESTRICT,
 day_number smallint NOT NULL CHECK(day_number BETWEEN 1 AND 3),
 label text NOT NULL,
 event_date date NOT NULL,
 qr_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(event_id,day_number),
 UNIQUE(event_id,event_date)
);
INSERT INTO public.recode_event_days(event_id,day_number,label,event_date)
SELECT e.id,d.day_number,'Day '||d.day_number,(e.starts_at AT TIME ZONE e.timezone)::date+(d.day_number-1)
FROM public.recode_events e CROSS JOIN generate_series(1,3) d(day_number)
WHERE e.slug='recode-1-0' ON CONFLICT(event_id,day_number) DO NOTHING;

ALTER TABLE public.recode_attendance ADD COLUMN event_day_id uuid;
UPDATE public.recode_attendance a SET event_day_id=d.id
FROM public.recode_event_days d WHERE d.event_id=a.event_id AND d.day_number=1 AND a.event_day_id IS NULL;
ALTER TABLE public.recode_attendance ALTER COLUMN event_day_id SET NOT NULL;
ALTER TABLE public.recode_attendance ADD CONSTRAINT recode_attendance_event_day_id_fkey
FOREIGN KEY(event_day_id) REFERENCES public.recode_event_days(id) ON DELETE RESTRICT;
ALTER TABLE public.recode_attendance DROP CONSTRAINT IF EXISTS recode_attendance_event_id_participant_id_key;
ALTER TABLE public.recode_attendance ADD CONSTRAINT recode_attendance_event_day_participant_key UNIQUE(event_day_id,participant_id);
ALTER TABLE public.recode_attendance ALTER COLUMN checkin_method SET DEFAULT 'manual';

ALTER TABLE public.recode_event_days ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.recode_event_days FROM anon,authenticated;
GRANT SELECT ON public.recode_event_days TO authenticated;
CREATE POLICY recode_event_days_admin_read ON public.recode_event_days FOR SELECT TO authenticated
USING(EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=(SELECT auth.uid())));

DROP FUNCTION public.checkin_my_recode_attendance();
DROP FUNCTION public.admin_checkin_recode_participant(uuid,text);
DROP FUNCTION public.admin_add_walkin_and_checkin(text,text,text,text,text,text,uuid,uuid[]);

CREATE OR REPLACE FUNCTION public.checkin_my_recode_attendance(p_qr_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
 v_uid uuid:=auth.uid(); v_day_id uuid; v_event_id uuid; v_day_number smallint;
 v_event_date date; v_timezone text; v_participant_id uuid; v_status text; v_checked timestamptz;
BEGIN
 IF v_uid IS NULL THEN RETURN jsonb_build_object('success',false,'error','Sign in to validate your attendance.'); END IF;
 SELECT d.id,d.event_id,d.day_number,d.event_date,e.timezone
 INTO v_day_id,v_event_id,v_day_number,v_event_date,v_timezone
 FROM public.recode_event_days d JOIN public.recode_events e ON e.id=d.event_id
 WHERE d.qr_token::text=trim(coalesce(p_qr_token,'')) AND e.slug='recode-1-0';
 IF v_day_id IS NULL THEN RETURN jsonb_build_object('success',false,'error','This is not a valid RECODE daily attendance QR.'); END IF;
 IF (now() AT TIME ZONE v_timezone)::date<>v_event_date THEN
  RETURN jsonb_build_object('success',false,'error','This QR is for Day '||v_day_number||' ('||to_char(v_event_date,'DD Mon YYYY')||'). Attendance can only be recorded on that day.');
 END IF;
 SELECT p.id,p.registration_status INTO v_participant_id,v_status
 FROM public.recode_participants p WHERE p.event_id=v_event_id AND p.account_user_id=v_uid LIMIT 1 FOR UPDATE;
 IF v_participant_id IS NULL THEN RETURN jsonb_build_object('success',false,'error','No RECODE registration is linked to this signed-in account.'); END IF;
 IF v_status<>'confirmed' THEN RETURN jsonb_build_object('success',false,'error','Your registration is not confirmed. Please contact the RECODE team.'); END IF;
 INSERT INTO public.recode_attendance(event_id,event_day_id,participant_id,checked_in_by,checkin_method)
 VALUES(v_event_id,v_day_id,v_participant_id,v_uid,'self_scan')
 ON CONFLICT(event_day_id,participant_id) DO NOTHING RETURNING checked_in_at INTO v_checked;
 IF NOT FOUND THEN
  SELECT a.checked_in_at INTO v_checked FROM public.recode_attendance a WHERE a.event_day_id=v_day_id AND a.participant_id=v_participant_id;
  RETURN jsonb_build_object('success',true,'already_checked_in',true,'day_number',v_day_number,'event_date',v_event_date,'checked_in_at',v_checked);
 END IF;
 RETURN jsonb_build_object('success',true,'already_checked_in',false,'day_number',v_day_number,'event_date',v_event_date,'checked_in_at',v_checked);
END;
$function$

REVOKE ALL ON FUNCTION public.checkin_my_recode_attendance(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.checkin_my_recode_attendance(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_checkin_recode_participant(p_participant_id uuid, p_day_id uuid, p_method text DEFAULT 'manual'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_uid uuid:=auth.uid(); v_event_id uuid; v_status text; v_checked timestamptz;
BEGIN
 IF v_uid IS NULL OR NOT EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=v_uid) THEN
  RETURN jsonb_build_object('success',false,'error','You do not have permission to check in participants.');
 END IF;
 SELECT p.event_id,p.registration_status INTO v_event_id,v_status FROM public.recode_participants p WHERE p.id=p_participant_id FOR UPDATE;
 IF v_event_id IS NULL THEN RETURN jsonb_build_object('success',false,'error','Participant registration not found.'); END IF;
 IF v_status<>'confirmed' THEN RETURN jsonb_build_object('success',false,'error','Confirm this registration before recording attendance.'); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.recode_event_days d WHERE d.id=p_day_id AND d.event_id=v_event_id) THEN
  RETURN jsonb_build_object('success',false,'error','Select a valid attendance day for this event.');
 END IF;
 INSERT INTO public.recode_attendance(event_id,event_day_id,participant_id,checked_in_by,checkin_method)
 VALUES(v_event_id,p_day_id,p_participant_id,v_uid,'manual')
 ON CONFLICT(event_day_id,participant_id) DO NOTHING RETURNING checked_in_at INTO v_checked;
 IF NOT FOUND THEN
  SELECT a.checked_in_at INTO v_checked FROM public.recode_attendance a WHERE a.event_day_id=p_day_id AND a.participant_id=p_participant_id;
  RETURN jsonb_build_object('success',true,'already_checked_in',true,'checked_in_at',v_checked);
 END IF;
 RETURN jsonb_build_object('success',true,'already_checked_in',false,'checked_in_at',v_checked);
END;
$function$

REVOKE ALL ON FUNCTION public.admin_checkin_recode_participant(uuid,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_checkin_recode_participant(uuid,uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_add_walkin_and_checkin(p_full_name text, p_email text, p_phone text, p_department text, p_institution text DEFAULT NULL::text, p_skill_level text DEFAULT 'Beginner'::text, p_primary_skill_id uuid DEFAULT NULL::uuid, p_other_skill_ids uuid[] DEFAULT '{}'::uuid[], p_day_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
 v_uid uuid:=auth.uid(); v_event_id uuid; v_participant_id uuid; v_existing_email text; v_existing_phone text;
 v_registration_code text; v_other uuid[]:=coalesce(p_other_skill_ids,'{}'::uuid[]);
BEGIN
 IF v_uid IS NULL OR NOT EXISTS(SELECT 1 FROM public.recode_admins a WHERE a.user_id=v_uid) THEN
  RETURN jsonb_build_object('success',false,'error','You do not have permission to add on-site registrations.');
 END IF;
 IF length(trim(coalesce(p_full_name,'')))<2 OR length(trim(coalesce(p_email,'')))<5 OR length(trim(coalesce(p_phone,'')))<7 OR length(trim(coalesce(p_department,'')))<2 THEN
  RETURN jsonb_build_object('success',false,'error','Enter the participant’s name, email, phone number and department or field.');
 END IF;
 IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN
  RETURN jsonb_build_object('success',false,'error','Choose a valid experience level.');
 END IF;
 IF p_primary_skill_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.recode_skill_options s WHERE s.id=p_primary_skill_id AND s.active=true) THEN
  RETURN jsonb_build_object('success',false,'error','Choose an available preferred skill area.');
 END IF;
 IF EXISTS(SELECT 1 FROM unnest(v_other) picked(skill_id) LEFT JOIN public.recode_skill_options s ON s.id=picked.skill_id AND s.active=true WHERE s.id IS NULL)
 OR (p_primary_skill_id IS NOT NULL AND p_primary_skill_id=ANY(v_other)) THEN
  RETURN jsonb_build_object('success',false,'error','Check the selected skill areas and try again.');
 END IF;
 SELECT e.id INTO v_event_id FROM public.recode_events e WHERE e.slug='recode-1-0' LIMIT 1;
 IF v_event_id IS NULL THEN RETURN jsonb_build_object('success',false,'error','The RECODE event could not be found.'); END IF;
 IF p_day_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.recode_event_days d WHERE d.id=p_day_id AND d.event_id=v_event_id) THEN
  RETURN jsonb_build_object('success',false,'error','Select a valid attendance day before adding a walk-in.');
 END IF;
 SELECT p.id,p.email,p.phone INTO v_participant_id,v_existing_email,v_existing_phone
 FROM public.recode_participants p WHERE p.event_id=v_event_id AND (lower(p.email)=lower(trim(p_email)) OR p.phone=trim(p_phone))
 ORDER BY p.created_at DESC LIMIT 1 FOR UPDATE;
 IF v_participant_id IS NOT NULL THEN
  IF lower(v_existing_email)<>lower(trim(p_email)) OR v_existing_phone<>trim(p_phone) THEN
   RETURN jsonb_build_object('success',false,'error','These contact details do not match the same registration. Search the existing registrations and check that participant in instead.');
  END IF;
  UPDATE public.recode_participants SET registration_status='confirmed',primary_skill_id=p_primary_skill_id,other_skill_ids=v_other,updated_at=now() WHERE id=v_participant_id;
 ELSE
  INSERT INTO public.recode_participants(event_id,full_name,email,phone,department,institution,skill_level,primary_skill_id,other_skill_ids,expectations,registration_status,is_walk_in)
  VALUES(v_event_id,trim(p_full_name),lower(trim(p_email)),trim(p_phone),trim(p_department),nullif(trim(coalesce(p_institution,'')),''),p_skill_level,p_primary_skill_id,v_other,'Added on site by the RECODE event team.','confirmed',true)
  RETURNING id,registration_code INTO v_participant_id,v_registration_code;
 END IF;
 DELETE FROM public.recode_participant_interests i WHERE i.participant_id=v_participant_id;
 IF p_primary_skill_id IS NOT NULL THEN
  INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary) VALUES(v_participant_id,p_primary_skill_id,true) ON CONFLICT(participant_id,skill_id) DO NOTHING;
 END IF;
 INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary)
 SELECT v_participant_id,picked.skill_id,false FROM unnest(v_other) picked(skill_id)
 WHERE picked.skill_id IS DISTINCT FROM p_primary_skill_id ON CONFLICT(participant_id,skill_id) DO NOTHING;
 UPDATE public.recode_participants SET registration_status='confirmed',is_walk_in=CASE WHEN is_walk_in THEN true ELSE is_walk_in END
 WHERE id=v_participant_id RETURNING registration_code INTO v_registration_code;
 INSERT INTO public.recode_attendance(event_id,event_day_id,participant_id,checked_in_by,checkin_method)
 VALUES(v_event_id,p_day_id,v_participant_id,v_uid,'manual') ON CONFLICT(event_day_id,participant_id) DO NOTHING;
 RETURN jsonb_build_object('success',true,'participant_id',v_participant_id,'registration_code',v_registration_code,'message','Registration details saved and attendance recorded for the selected day.');
EXCEPTION WHEN unique_violation THEN
 RETURN jsonb_build_object('success',false,'error','An existing registration already uses this email or phone number. Search for the participant before adding them again.');
END;
$function$

REVOKE ALL ON FUNCTION public.admin_add_walkin_and_checkin(text,text,text,text,text,text,uuid,uuid[],uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_add_walkin_and_checkin(text,text,text,text,text,text,uuid,uuid[],uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_recode_account()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
 v_uid uuid:=auth.uid(); v_email text; v_confirmed_at timestamptz; v_event_id uuid;
 v_participant_id uuid; v_linked_user_id uuid; v_result jsonb;
BEGIN
 IF v_uid IS NULL THEN RETURN jsonb_build_object('success',false,'error','Sign in with your registration email to continue.'); END IF;
 SELECT lower(u.email),u.email_confirmed_at INTO v_email,v_confirmed_at FROM auth.users u WHERE u.id=v_uid;
 IF v_email IS NULL OR v_confirmed_at IS NULL THEN RETURN jsonb_build_object('success',false,'error','Verify your email address before opening your registration.'); END IF;
 SELECT e.id INTO v_event_id FROM public.recode_events e WHERE e.slug='recode-1-0' LIMIT 1;
 SELECT p.id,p.account_user_id INTO v_participant_id,v_linked_user_id
 FROM public.recode_participants p WHERE p.event_id=v_event_id AND lower(p.email)=v_email AND p.registration_status<>'cancelled'
 ORDER BY p.created_at DESC LIMIT 1 FOR UPDATE;
 IF v_participant_id IS NULL THEN RETURN jsonb_build_object('success',false,'error','We could not find a RECODE registration for this email. Use the same email address you entered when registering.'); END IF;
 IF v_linked_user_id IS NOT NULL AND v_linked_user_id<>v_uid THEN RETURN jsonb_build_object('success',false,'error','This registration is already connected to another verified account. Please contact the RECODE team.'); END IF;
 IF v_linked_user_id IS NULL THEN
  UPDATE public.recode_participants SET account_user_id=v_uid WHERE id=v_participant_id AND account_user_id IS NULL;
  IF NOT FOUND THEN RETURN jsonb_build_object('success',false,'error','We could not securely connect this registration. Please sign in again or contact the RECODE team.'); END IF;
 END IF;
 SELECT jsonb_build_object('success',true,'participant',jsonb_build_object(
  'id',p.id,'full_name',p.full_name,'email',p.email,'phone',p.phone,'department',p.department,'institution',p.institution,
  'skill_level',p.skill_level,'primary_skill_id',p.primary_skill_id,'other_skill_ids',p.other_skill_ids,'expectations',p.expectations,
  'photo_path',p.photo_path,'registration_code',p.registration_code,'registration_status',p.registration_status,'is_walk_in',p.is_walk_in,
  'created_at',p.created_at,
  'interests',coalesce((SELECT jsonb_agg(jsonb_build_object('skill_id',s.id,'name',s.name,'is_primary',i.is_primary) ORDER BY i.is_primary DESC,s.sort_order,s.name)
    FROM public.recode_participant_interests i JOIN public.recode_skill_options s ON s.id=i.skill_id WHERE i.participant_id=p.id),'[]'::jsonb),
  'event',jsonb_build_object('name',e.name,'starts_at',e.starts_at,'timezone',e.timezone,'venue',e.venue,'venue_address',e.venue_address),
  'attendance_days',(SELECT coalesce(jsonb_agg(jsonb_build_object('day_number',d.day_number,'label',d.label,'event_date',d.event_date,'checked_in_at',a.checked_in_at,'checkin_method',a.checkin_method) ORDER BY d.day_number),'[]'::jsonb)
    FROM public.recode_event_days d LEFT JOIN public.recode_attendance a ON a.event_day_id=d.id AND a.participant_id=p.id WHERE d.event_id=p.event_id)
 )) INTO v_result
 FROM public.recode_participants p JOIN public.recode_events e ON e.id=p.event_id WHERE p.id=v_participant_id;
 RETURN v_result;
END;
$function$

REVOKE ALL ON FUNCTION public.get_my_recode_account() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_recode_account() TO authenticated;
