-- Keep the official original flyers as independently managed event assets.
ALTER TABLE public.recode_events
  ADD COLUMN IF NOT EXISTS program_flyer_path text,
  ADD COLUMN IF NOT EXISTS partnership_flyer_path text;

-- Require an institution for every new online and walk-in registration.
-- Existing participant rows are intentionally preserved as-is.
DO $migration$
DECLARE
  v_register_definition text;
  v_walkin_definition text;
BEGIN
  v_register_definition := pg_get_functiondef(
    'public.register_recode_participant(text,text,text,text,text,text,uuid,uuid[],text,text)'::regprocedure
  );

  IF position($decl$ v_email text:=lower(trim(coalesce(p_email,''))); v_name text:=trim(coalesce(p_full_name,''));$decl$ IN v_register_definition) = 0 THEN
    RAISE EXCEPTION 'Could not locate the expected declaration in register_recode_participant';
  END IF;
  v_register_definition := replace(
    v_register_definition,
    $decl$ v_email text:=lower(trim(coalesce(p_email,''))); v_name text:=trim(coalesce(p_full_name,''));$decl$,
    $decl$ v_email text:=lower(trim(coalesce(p_email,''))); v_name text:=trim(coalesce(p_full_name,'')); v_institution text:=trim(coalesce(p_institution,''));$decl$
  );

  IF position($validation$ IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN$validation$ IN v_register_definition) = 0 THEN
    RAISE EXCEPTION 'Could not locate the expected validation point in register_recode_participant';
  END IF;
  v_register_definition := replace(
    v_register_definition,
    $validation$ IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN$validation$,
    $validation$ IF length(v_institution)<2 OR length(v_institution)>160 THEN
  RETURN jsonb_build_object('success',false,'error','Enter your institution (2–160 characters).');
 END IF;
 IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN$validation$
  );

  IF position($update$institution=nullif(trim(coalesce(p_institution,'')),''),skill_level$update$ IN v_register_definition) = 0 THEN
    RAISE EXCEPTION 'Could not locate the institution update in register_recode_participant';
  END IF;
  v_register_definition := replace(
    v_register_definition,
    $update$institution=nullif(trim(coalesce(p_institution,'')),''),skill_level$update$,
    $update$institution=v_institution,skill_level$update$
  );

  IF position($insert$trim(p_department),nullif(trim(coalesce(p_institution,'')),''),p_skill_level$insert$ IN v_register_definition) = 0 THEN
    RAISE EXCEPTION 'Could not locate the institution insert in register_recode_participant';
  END IF;
  v_register_definition := replace(
    v_register_definition,
    $insert$trim(p_department),nullif(trim(coalesce(p_institution,'')),''),p_skill_level$insert$,
    $insert$trim(p_department),v_institution,p_skill_level$insert$
  );

  v_walkin_definition := pg_get_functiondef(
    'public.admin_add_walkin_and_checkin(text,text,text,text,text,text,uuid,uuid[],uuid)'::regprocedure
  );

  IF position($decl$v_registration_code text; v_other uuid[]:=coalesce(p_other_skill_ids,'{}'::uuid[]);$decl$ IN v_walkin_definition) = 0 THEN
    RAISE EXCEPTION 'Could not locate the expected declaration in admin_add_walkin_and_checkin';
  END IF;
  v_walkin_definition := replace(
    v_walkin_definition,
    $decl$v_registration_code text; v_other uuid[]:=coalesce(p_other_skill_ids,'{}'::uuid[]);$decl$,
    $decl$v_registration_code text; v_other uuid[]:=coalesce(p_other_skill_ids,'{}'::uuid[]); v_institution text:=trim(coalesce(p_institution,''));$decl$
  );

  IF position($validation$ IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN$validation$ IN v_walkin_definition) = 0 THEN
    RAISE EXCEPTION 'Could not locate the expected validation point in admin_add_walkin_and_checkin';
  END IF;
  v_walkin_definition := replace(
    v_walkin_definition,
    $validation$ IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN$validation$,
    $validation$ IF length(v_institution)<2 OR length(v_institution)>160 THEN
  RETURN jsonb_build_object('success',false,'error','Enter the institution (2–160 characters).');
 END IF;
 IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN$validation$
  );

  IF position($update$UPDATE public.recode_participants SET registration_status='confirmed',primary_skill_id=p_primary_skill_id,other_skill_ids=v_other,updated_at=now() WHERE id=v_participant_id;$update$ IN v_walkin_definition) = 0 THEN
    RAISE EXCEPTION 'Could not locate the existing walk-in participant update';
  END IF;
  v_walkin_definition := replace(
    v_walkin_definition,
    $update$UPDATE public.recode_participants SET registration_status='confirmed',primary_skill_id=p_primary_skill_id,other_skill_ids=v_other,updated_at=now() WHERE id=v_participant_id;$update$,
    $update$UPDATE public.recode_participants SET registration_status='confirmed',institution=v_institution,primary_skill_id=p_primary_skill_id,other_skill_ids=v_other,updated_at=now() WHERE id=v_participant_id;$update$
  );

  IF position($insert$VALUES(v_event_id,trim(p_full_name),lower(trim(p_email)),trim(p_phone),trim(p_department),nullif(trim(coalesce(p_institution,'')),''),p_skill_level$insert$ IN v_walkin_definition) = 0 THEN
    RAISE EXCEPTION 'Could not locate the walk-in participant insert';
  END IF;
  v_walkin_definition := replace(
    v_walkin_definition,
    $insert$VALUES(v_event_id,trim(p_full_name),lower(trim(p_email)),trim(p_phone),trim(p_department),nullif(trim(coalesce(p_institution,'')),''),p_skill_level$insert$,
    $insert$VALUES(v_event_id,trim(p_full_name),lower(trim(p_email)),trim(p_phone),trim(p_department),v_institution,p_skill_level$insert$
  );

  EXECUTE v_register_definition;
  EXECUTE v_walkin_definition;
END;
$migration$;

COMMENT ON COLUMN public.recode_events.program_flyer_path IS 'Object path for the official unmodified RECODE programme flyer in recode-event-media.';
COMMENT ON COLUMN public.recode_events.partnership_flyer_path IS 'Object path for the separate original RECODE partnership flyer in recode-event-media.';
