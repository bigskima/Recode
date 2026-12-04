ALTER TABLE public.recode_participants
  ADD COLUMN IF NOT EXISTS account_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS is_walk_in boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS recode_participants_account_user_id_uidx
  ON public.recode_participants(account_user_id)
  WHERE account_user_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.get_my_recode_account()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_confirmed_at timestamptz;
  v_event_id uuid;
  v_participant_id uuid;
  v_linked_user_id uuid;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','Sign in with your registration email to continue.');
  END IF;

  SELECT lower(u.email),u.email_confirmed_at
    INTO v_email,v_confirmed_at
  FROM auth.users u
  WHERE u.id=v_uid;

  IF v_email IS NULL OR v_confirmed_at IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','Verify your email address before opening your registration.');
  END IF;

  SELECT e.id INTO v_event_id
  FROM public.recode_events e
  WHERE e.slug='recode-1-0'
  LIMIT 1;

  SELECT p.id,p.account_user_id
    INTO v_participant_id,v_linked_user_id
  FROM public.recode_participants p
  WHERE p.event_id=v_event_id
    AND lower(p.email)=v_email
    AND p.registration_status<>'cancelled'
  ORDER BY p.created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF v_participant_id IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','We could not find a RECODE registration for this email. Use the same email address you entered when registering.');
  END IF;

  IF v_linked_user_id IS NOT NULL AND v_linked_user_id<>v_uid THEN
    RETURN jsonb_build_object('success',false,'error','This registration is already connected to another verified account. Please contact the RECODE team.');
  END IF;

  IF v_linked_user_id IS NULL THEN
    UPDATE public.recode_participants
    SET account_user_id=v_uid
    WHERE id=v_participant_id AND account_user_id IS NULL;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('success',false,'error','We could not securely connect this registration. Please sign in again or contact the RECODE team.');
    END IF;
  END IF;

  SELECT jsonb_build_object(
    'success',true,
    'participant',jsonb_build_object(
      'id',p.id,
      'full_name',p.full_name,
      'email',p.email,
      'phone',p.phone,
      'department',p.department,
      'institution',p.institution,
      'skill_level',p.skill_level,
      'primary_skill_id',p.primary_skill_id,
      'other_skill_ids',p.other_skill_ids,
      'expectations',p.expectations,
      'photo_path',p.photo_path,
      'registration_code',p.registration_code,
      'qr_token',p.qr_token,
      'registration_status',p.registration_status,
      'is_walk_in',p.is_walk_in,
      'created_at',p.created_at,
      'interests',coalesce((
        SELECT jsonb_agg(jsonb_build_object(
          'skill_id',s.id,
          'name',s.name,
          'is_primary',i.is_primary
        ) ORDER BY i.is_primary DESC,s.sort_order,s.name)
        FROM public.recode_participant_interests i
        JOIN public.recode_skill_options s ON s.id=i.skill_id
        WHERE i.participant_id=p.id
      ),'[]'::jsonb),
      'event',jsonb_build_object(
        'name',e.name,
        'starts_at',e.starts_at,
        'timezone',e.timezone,
        'venue',e.venue,
        'venue_address',e.venue_address
      ),
      'attendance',(
        SELECT jsonb_build_object(
          'checked_in_at',a.checked_in_at,
          'checkin_method',a.checkin_method
        )
        FROM public.recode_attendance a
        WHERE a.event_id=p.event_id AND a.participant_id=p.id
        LIMIT 1
      )
    )
  ) INTO v_result
  FROM public.recode_participants p
  JOIN public.recode_events e ON e.id=p.event_id
  WHERE p.id=v_participant_id;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_my_recode_account() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_recode_account() TO authenticated;

CREATE OR REPLACE FUNCTION public.update_my_recode_preferences(
  p_primary_skill_id uuid,
  p_other_skill_ids uuid[] DEFAULT '{}'::uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_participant_id uuid;
  v_event_starts_at timestamptz;
  v_other uuid[] := coalesce(p_other_skill_ids,'{}'::uuid[]);
  v_account jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','Sign in to update your skill preferences.');
  END IF;

  v_account := public.get_my_recode_account();
  IF coalesce((v_account->>'success')::boolean,false)=false THEN
    RETURN v_account;
  END IF;

  SELECT p.id,e.starts_at
    INTO v_participant_id,v_event_starts_at
  FROM public.recode_participants p
  JOIN public.recode_events e ON e.id=p.event_id
  WHERE p.account_user_id=v_uid
  LIMIT 1
  FOR UPDATE OF p;

  IF v_participant_id IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','Your registration could not be found.');
  END IF;

  IF v_event_starts_at<=now() THEN
    RETURN jsonb_build_object('success',false,'error','Skill preferences can no longer be changed after the event has started.');
  END IF;

  IF p_primary_skill_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.recode_skill_options s
    WHERE s.id=p_primary_skill_id AND s.active=true
  ) THEN
    RETURN jsonb_build_object('success',false,'error','Choose an available preferred skill area.');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM unnest(v_other) picked(skill_id)
    LEFT JOIN public.recode_skill_options s ON s.id=picked.skill_id AND s.active=true
    WHERE s.id IS NULL
  ) THEN
    RETURN jsonb_build_object('success',false,'error','One of the selected skill areas is no longer available.');
  END IF;

  IF p_primary_skill_id IS NOT NULL AND p_primary_skill_id=ANY(v_other) THEN
    RETURN jsonb_build_object('success',false,'error','Choose each skill area only once.');
  END IF;

  DELETE FROM public.recode_participant_interests i
  WHERE i.participant_id=v_participant_id;

  UPDATE public.recode_participants p
  SET primary_skill_id=p_primary_skill_id,
      other_skill_ids=v_other,
      updated_at=now()
  WHERE p.id=v_participant_id;

  IF p_primary_skill_id IS NOT NULL THEN
    INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary)
    VALUES(v_participant_id,p_primary_skill_id,true)
    ON CONFLICT(participant_id,skill_id) DO NOTHING;
  END IF;

  INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary)
  SELECT v_participant_id,picked.skill_id,false
  FROM unnest(v_other) picked(skill_id)
  WHERE picked.skill_id IS DISTINCT FROM p_primary_skill_id
  ON CONFLICT(participant_id,skill_id) DO NOTHING;

  RETURN public.get_my_recode_account();
END;
$function$;

REVOKE ALL ON FUNCTION public.update_my_recode_preferences(uuid,uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.update_my_recode_preferences(uuid,uuid[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_checkin_recode_participant(
  p_participant_id uuid,
  p_method text DEFAULT 'manual'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_event_id uuid;
  v_status text;
  v_checked_in_at timestamptz;
  v_method text := CASE WHEN p_method='qr' THEN 'qr' ELSE 'manual' END;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.recode_admins a WHERE a.user_id=v_uid
  ) THEN
    RETURN jsonb_build_object('success',false,'error','You do not have permission to check in participants.');
  END IF;

  SELECT p.event_id,p.registration_status
    INTO v_event_id,v_status
  FROM public.recode_participants p
  WHERE p.id=p_participant_id
  FOR UPDATE;

  IF v_event_id IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','Participant registration not found.');
  END IF;

  IF v_status<>'confirmed' THEN
    RETURN jsonb_build_object('success',false,'error','Confirm this registration before recording attendance.');
  END IF;

  INSERT INTO public.recode_attendance(event_id,participant_id,checked_in_by,checkin_method)
  VALUES(v_event_id,p_participant_id,v_uid,v_method)
  ON CONFLICT(event_id,participant_id) DO NOTHING;

  INSERT INTO public.recode_attendance(event_id,participant_id,checked_in_by,checkin_method)
  VALUES(v_event_id,p_participant_id,v_uid,v_method)
  ON CONFLICT(event_id,participant_id) DO NOTHING
  RETURNING checked_in_at INTO v_checked_in_at;

  IF NOT FOUND THEN
    SELECT a.checked_in_at INTO v_checked_in_at
    FROM public.recode_attendance a
    WHERE a.event_id=v_event_id AND a.participant_id=p_participant_id;
    RETURN jsonb_build_object('success',true,'already_checked_in',true,'checked_in_at',v_checked_in_at);
  END IF;

  RETURN jsonb_build_object('success',true,'already_checked_in',false,'checked_in_at',v_checked_in_at);
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_checkin_recode_participant(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_checkin_recode_participant(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_add_walkin_and_checkin(
  p_full_name text,
  p_email text,
  p_phone text,
  p_department text,
  p_institution text DEFAULT NULL,
  p_skill_level text DEFAULT 'Beginner',
  p_primary_skill_id uuid DEFAULT NULL,
  p_other_skill_ids uuid[] DEFAULT '{}'::uuid[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_event_id uuid;
  v_participant_id uuid;
  v_existing_email text;
  v_existing_phone text;
  v_registration_code text;
  v_other uuid[] := coalesce(p_other_skill_ids,'{}'::uuid[]);
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.recode_admins a WHERE a.user_id=v_uid
  ) THEN
    RETURN jsonb_build_object('success',false,'error','You do not have permission to add on-site registrations.');
  END IF;

  IF length(trim(coalesce(p_full_name,'')))<2
    OR length(trim(coalesce(p_email,'')))<5
    OR length(trim(coalesce(p_phone,'')))<7
    OR length(trim(coalesce(p_department,'')))<2 THEN
    RETURN jsonb_build_object('success',false,'error','Enter the participant’s name, email, phone number and department or field.');
  END IF;

  IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN
    RETURN jsonb_build_object('success',false,'error','Choose a valid experience level.');
  END IF;

  IF p_primary_skill_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.recode_skill_options s
    WHERE s.id=p_primary_skill_id AND s.active=true
  ) THEN
    RETURN jsonb_build_object('success',false,'error','Choose an available preferred skill area.');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM unnest(v_other) picked(skill_id)
    LEFT JOIN public.recode_skill_options s ON s.id=picked.skill_id AND s.active=true
    WHERE s.id IS NULL
  ) OR (p_primary_skill_id IS NOT NULL AND p_primary_skill_id=ANY(v_other)) THEN
    RETURN jsonb_build_object('success',false,'error','Check the selected skill areas and try again.');
  END IF;

  SELECT e.id INTO v_event_id
  FROM public.recode_events e
  WHERE e.slug='recode-1-0'
  LIMIT 1;

  IF v_event_id IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','The RECODE event could not be found.');
  END IF;

  SELECT p.id,p.email,p.phone
    INTO v_participant_id,v_existing_email,v_existing_phone
  FROM public.recode_participants p
  WHERE p.event_id=v_event_id
    AND (lower(p.email)=lower(trim(p_email)) OR p.phone=trim(p_phone))
  ORDER BY p.created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF v_participant_id IS NOT NULL THEN
    IF lower(v_existing_email)<>lower(trim(p_email)) OR v_existing_phone<>trim(p_phone) THEN
      RETURN jsonb_build_object('success',false,'error','These contact details do not match the same registration. Search the existing registrations and check that participant in instead.');
    END IF;

    UPDATE public.recode_participants
    SET registration_status='confirmed',
        primary_skill_id=p_primary_skill_id,
        other_skill_ids=v_other,
        updated_at=now()
    WHERE id=v_participant_id;
  ELSE
    INSERT INTO public.recode_participants(
      event_id,full_name,email,phone,department,institution,skill_level,
      primary_skill_id,other_skill_ids,expectations,registration_status,is_walk_in
    )
    VALUES(
      v_event_id,trim(p_full_name),lower(trim(p_email)),trim(p_phone),trim(p_department),
      nullif(trim(coalesce(p_institution,'')),''),p_skill_level,
      p_primary_skill_id,v_other,'Added on site by the RECODE event team.','confirmed',true
    )
    RETURNING id,registration_code INTO v_participant_id,v_registration_code;

  END IF;

  DELETE FROM public.recode_participant_interests i
  WHERE i.participant_id=v_participant_id;

  IF p_primary_skill_id IS NOT NULL THEN
    INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary)
    VALUES(v_participant_id,p_primary_skill_id,true)
    ON CONFLICT(participant_id,skill_id) DO NOTHING;
  END IF;

  INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary)
  SELECT v_participant_id,picked.skill_id,false
  FROM unnest(v_other) picked(skill_id)
  WHERE picked.skill_id IS DISTINCT FROM p_primary_skill_id
  ON CONFLICT(participant_id,skill_id) DO NOTHING;

  UPDATE public.recode_participants
  SET registration_status='confirmed',
      is_walk_in=CASE WHEN is_walk_in THEN true ELSE is_walk_in END
  WHERE id=v_participant_id
  RETURNING registration_code INTO v_registration_code;

  INSERT INTO public.recode_attendance(event_id,participant_id,checked_in_by,checkin_method)
  VALUES(v_event_id,v_participant_id,v_uid,'manual')
  ON CONFLICT(event_id,participant_id) DO NOTHING;

  RETURN jsonb_build_object(
    'success',true,
    'participant_id',v_participant_id,
    'registration_code',v_registration_code,
    'message','Registration details saved and attendance recorded.'
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('success',false,'error','An existing registration already uses this email or phone number. Search for the participant before adding them again.');
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_add_walkin_and_checkin(text,text,text,text,text,text,uuid,uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_add_walkin_and_checkin(text,text,text,text,text,text,uuid,uuid[]) TO authenticated;
