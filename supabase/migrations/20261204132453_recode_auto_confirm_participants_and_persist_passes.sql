CREATE OR REPLACE FUNCTION public.recode_auto_confirm_participant()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.registration_status = 'pending' THEN
    NEW.registration_status := 'confirmed';
  END IF;
  IF NEW.qr_token IS NULL THEN
    NEW.qr_token := gen_random_uuid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS recode_auto_confirm_participant_trigger ON public.recode_participants;
CREATE TRIGGER recode_auto_confirm_participant_trigger
BEFORE INSERT OR UPDATE OF registration_status, qr_token
ON public.recode_participants
FOR EACH ROW
EXECUTE FUNCTION public.recode_auto_confirm_participant();

UPDATE public.recode_participants
SET registration_status = 'confirmed'
WHERE registration_status = 'pending';

COMMENT ON FUNCTION public.recode_auto_confirm_participant() IS
'Automatically confirms valid participant registrations; event-day attendance remains separately recorded in recode_attendance.';