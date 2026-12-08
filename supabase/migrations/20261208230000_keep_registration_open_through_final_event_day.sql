-- Keep public registration enabled through the final scheduled RECODE day.
-- The event's manual registration switch may only close registration after
-- the final event date in the Africa/Lagos timezone.

CREATE OR REPLACE FUNCTION public.keep_recode_registration_open_through_last_day()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_last_event_date date;
BEGIN
  IF NEW.registration_open = false THEN
    SELECT max(event_date)
      INTO v_last_event_date
      FROM public.recode_event_days
     WHERE event_id = NEW.id;

    IF v_last_event_date IS NOT NULL
       AND (now() AT TIME ZONE 'Africa/Lagos')::date <= v_last_event_date THEN
      NEW.registration_open := true;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS recode_keep_registration_open_through_last_day
  ON public.recode_events;

CREATE TRIGGER recode_keep_registration_open_through_last_day
BEFORE UPDATE OF registration_open ON public.recode_events
FOR EACH ROW
EXECUTE FUNCTION public.keep_recode_registration_open_through_last_day();

-- Repair the event flag if it was previously switched off before the final day.
UPDATE public.recode_events e
   SET registration_open = true
 WHERE e.slug = 'recode-1-0'
   AND e.registration_open = false
   AND (now() AT TIME ZONE 'Africa/Lagos')::date <= (
     SELECT max(d.event_date)
       FROM public.recode_event_days d
      WHERE d.event_id = e.id
   );
