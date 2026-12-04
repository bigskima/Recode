ALTER TABLE public.recode_attendance
  DROP CONSTRAINT IF EXISTS recode_attendance_checkin_method_check;
ALTER TABLE public.recode_attendance
  ADD CONSTRAINT recode_attendance_checkin_method_check
  CHECK (checkin_method = ANY (ARRAY['self_scan'::text, 'manual'::text]));

CREATE OR REPLACE FUNCTION public.checkin_my_recode_attendance()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_event_id uuid;
  v_participant_id uuid;
  v_status text;
  v_checked_in_at timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Sign in to validate your registration.');
  END IF;

  SELECT e.id INTO v_event_id
  FROM public.recode_events e
  WHERE e.slug = 'recode-1-0'
  LIMIT 1;

  IF v_event_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'The RECODE event could not be found.');
  END IF;

  SELECT p.id, p.registration_status
    INTO v_participant_id, v_status
  FROM public.recode_participants p
  WHERE p.event_id = v_event_id
    AND p.account_user_id = v_uid
  LIMIT 1
  FOR UPDATE;

  IF v_participant_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'No RECODE registration is linked to this signed-in account.');
  END IF;

  IF v_status <> 'confirmed' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Your registration is not confirmed. Please contact the RECODE team.');
  END IF;

  INSERT INTO public.recode_attendance(event_id, participant_id, checked_in_by, checkin_method)
  VALUES (v_event_id, v_participant_id, v_uid, 'self_scan')
  ON CONFLICT (event_id, participant_id) DO NOTHING
  RETURNING checked_in_at INTO v_checked_in_at;

  IF NOT FOUND THEN
    SELECT a.checked_in_at INTO v_checked_in_at
    FROM public.recode_attendance a
    WHERE a.event_id = v_event_id AND a.participant_id = v_participant_id;

    RETURN jsonb_build_object(
      'success', true,
      'already_checked_in', true,
      'checked_in_at', v_checked_in_at
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'already_checked_in', false,
    'checked_in_at', v_checked_in_at
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.checkin_my_recode_attendance() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkin_my_recode_attendance() TO authenticated;

-- Personal pass tokens are no longer issued; the public event poster carries the shared code.
CREATE OR REPLACE FUNCTION public.recode_auto_confirm_participant()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.registration_status = 'pending' THEN
    NEW.registration_status := 'confirmed';
  END IF;
  RETURN NEW;
END;
$$;
