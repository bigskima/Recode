CREATE OR REPLACE FUNCTION public.register_recode_participant(
  p_full_name text,
  p_email text,
  p_phone text,
  p_department text,
  p_institution text,
  p_skill_level text,
  p_primary_skill_id uuid,
  p_other_skill_ids uuid[],
  p_expectations text,
  p_photo_path text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_event_id uuid;
  v_participant_id uuid;
  v_registration_code text;
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name text := trim(coalesce(p_full_name, ''));
  v_other uuid[] := coalesce(p_other_skill_ids, '{}'::uuid[]);
BEGIN
  IF length(v_name)<2 OR length(v_name)>120 THEN
    RETURN jsonb_build_object('success',false,'error','Enter your full name (2–120 characters).');
  END IF;
  IF v_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$' OR length(v_email)>254 THEN
    RETURN jsonb_build_object('success',false,'error','Enter a valid email address.');
  END IF;
  IF length(trim(coalesce(p_phone,'')))<7 OR length(trim(p_phone))>30 THEN
    RETURN jsonb_build_object('success',false,'error','Enter a valid phone number.');
  END IF;
  IF length(trim(coalesce(p_department,'')))<2 OR length(trim(p_department))>120 THEN
    RETURN jsonb_build_object('success',false,'error','Enter your department or field.');
  END IF;
  IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN
    RETURN jsonb_build_object('success',false,'error','Select a valid experience level.');
  END IF;
  IF length(trim(coalesce(p_expectations,'')))<5 OR length(trim(p_expectations))>2000 THEN
    RETURN jsonb_build_object('success',false,'error','Tell us what you hope to gain (5–2,000 characters).');
  END IF;
  IF p_photo_path IS NOT NULL AND (
    p_photo_path !~ '^participants/[A-Za-z0-9._-]{1,200}$'
    OR NOT EXISTS (
      SELECT 1 FROM storage.objects
      WHERE bucket_id='recode-profile-photos' AND name=p_photo_path
    )
  ) THEN
    RETURN jsonb_build_object('success',false,'error','Your photo could not be verified. Please upload it again or continue without a photo.');
  END IF;

  SELECT id INTO v_event_id
  FROM public.recode_events
  WHERE slug='recode-1-0' AND registration_open=true
  LIMIT 1;
  IF v_event_id IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','Registration is currently closed.');
  END IF;

  -- A participant may register without selecting a skill. Any preference they
  -- do provide must reference an active programme skill.
  IF p_primary_skill_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.recode_skill_options
    WHERE id=p_primary_skill_id AND active=true
  ) THEN
    RETURN jsonb_build_object('success',false,'error','That preferred skill area is no longer available. Please choose another one.');
  END IF;
  IF EXISTS (
    SELECT 1
    FROM unnest(v_other) sid
    LEFT JOIN public.recode_skill_options s ON s.id=sid AND s.active=true
    WHERE s.id IS NULL
  ) THEN
    RETURN jsonb_build_object('success',false,'error','One of the selected skill areas is unavailable.');
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.recode_participants
    WHERE event_id=v_event_id AND lower(email)=v_email
      AND registration_status<>'cancelled'
  ) THEN
    RETURN jsonb_build_object('success',false,'error','This email is already registered for Recode 1.0.');
  END IF;

  INSERT INTO public.recode_participants(
    event_id,full_name,email,phone,department,institution,skill_level,
    primary_skill_id,other_skill_ids,expectations,photo_path,registration_status
  )
  VALUES(
    v_event_id,v_name,v_email,trim(p_phone),trim(p_department),
    nullif(trim(coalesce(p_institution,'')),''),p_skill_level,
    p_primary_skill_id,v_other,trim(p_expectations),p_photo_path,'pending'
  )
  RETURNING id,registration_code INTO v_participant_id,v_registration_code;

  IF p_primary_skill_id IS NOT NULL THEN
    INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary)
    VALUES(v_participant_id,p_primary_skill_id,true)
    ON CONFLICT(participant_id,skill_id) DO NOTHING;
  END IF;

  INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary)
  SELECT v_participant_id,sid,false
  FROM unnest(v_other) sid
  WHERE sid IS DISTINCT FROM p_primary_skill_id
  ON CONFLICT(participant_id,skill_id) DO NOTHING;

  RETURN jsonb_build_object(
    'success',true,
    'registration_code',v_registration_code,
    'status','pending'
  );
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('success',false,'error','This email is already registered for Recode 1.0.');
END;
$function$;