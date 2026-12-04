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
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.recode_admins a WHERE a.user_id = v_uid
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'You do not have permission to check in participants.');
  END IF;

  SELECT p.event_id, p.registration_status
    INTO v_event_id, v_status
  FROM public.recode_participants p
  WHERE p.id = p_participant_id
  FOR UPDATE;

  IF v_event_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Participant registration not found.');
  END IF;

  IF v_status <> 'confirmed' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Confirm this registration before recording attendance.');
  END IF;

  INSERT INTO public.recode_attendance(event_id, participant_id, checked_in_by, checkin_method)
  VALUES (v_event_id, p_participant_id, v_uid, 'manual')
  ON CONFLICT (event_id, participant_id) DO NOTHING
  RETURNING checked_in_at INTO v_checked_in_at;

  IF NOT FOUND THEN
    SELECT a.checked_in_at INTO v_checked_in_at
    FROM public.recode_attendance a
    WHERE a.event_id = v_event_id AND a.participant_id = p_participant_id;

    RETURN jsonb_build_object('success', true, 'already_checked_in', true, 'checked_in_at', v_checked_in_at);
  END IF;

  RETURN jsonb_build_object('success', true, 'already_checked_in', false, 'checked_in_at', v_checked_in_at);
END;
$function$;
