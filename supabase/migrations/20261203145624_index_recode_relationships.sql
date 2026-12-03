DROP INDEX IF EXISTS public.recode_attendance_event_participant_uidx;
CREATE INDEX IF NOT EXISTS recode_attendance_checked_in_by_idx ON public.recode_attendance(checked_in_by);
CREATE INDEX IF NOT EXISTS recode_attendance_participant_idx ON public.recode_attendance(participant_id);
CREATE INDEX IF NOT EXISTS recode_learning_groups_skill_idx ON public.recode_learning_groups(skill_id);
CREATE INDEX IF NOT EXISTS recode_participants_primary_skill_idx ON public.recode_participants(primary_skill_id);
