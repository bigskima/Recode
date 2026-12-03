CREATE UNIQUE INDEX IF NOT EXISTS recode_attendance_event_participant_uidx ON public.recode_attendance(event_id,participant_id);
