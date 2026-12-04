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
