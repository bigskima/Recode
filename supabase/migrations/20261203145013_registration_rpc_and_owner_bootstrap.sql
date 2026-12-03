CREATE OR REPLACE FUNCTION public.register_recode_participant(
 p_full_name text,p_email text,p_phone text,p_department text,p_institution text,
 p_skill_level text,p_primary_skill_id uuid,p_other_skill_ids uuid[],p_expectations text,p_photo_path text DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp
AS $$
DECLARE v_event_id uuid;v_participant_id uuid;v_registration_code text;
 v_email text:=lower(trim(coalesce(p_email,'')));v_name text:=trim(coalesce(p_full_name,''));v_other uuid[]:=coalesce(p_other_skill_ids,'{}'::uuid[]);
BEGIN
 IF length(v_name)<2 OR length(v_name)>120 THEN RETURN jsonb_build_object('success',false,'error','Enter your full name (2–120 characters).'); END IF;
 IF v_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' OR length(v_email)>254 THEN RETURN jsonb_build_object('success',false,'error','Enter a valid email address.'); END IF;
 IF length(trim(coalesce(p_phone,'')))<7 OR length(trim(p_phone))>30 THEN RETURN jsonb_build_object('success',false,'error','Enter a valid phone number.'); END IF;
 IF length(trim(coalesce(p_department,'')))<2 OR length(trim(p_department))>120 THEN RETURN jsonb_build_object('success',false,'error','Enter your department or field.'); END IF;
 IF p_skill_level NOT IN ('Beginner','Some experience','Intermediate','Advanced') THEN RETURN jsonb_build_object('success',false,'error','Select a valid experience level.'); END IF;
 IF length(trim(coalesce(p_expectations,'')))<5 OR length(trim(p_expectations))>2000 THEN RETURN jsonb_build_object('success',false,'error','Tell us what you hope to gain (5–2,000 characters).'); END IF;
 IF p_photo_path IS NOT NULL THEN RETURN jsonb_build_object('success',false,'error','Photo upload will be enabled after secure upload setup. You can register without a photo.'); END IF;
 SELECT id INTO v_event_id FROM public.recode_events WHERE slug='recode-1-0' AND registration_open=true LIMIT 1;
 IF v_event_id IS NULL THEN RETURN jsonb_build_object('success',false,'error','Registration is currently closed.'); END IF;
 IF NOT EXISTS(SELECT 1 FROM public.recode_skill_options WHERE id=p_primary_skill_id AND active=true) THEN RETURN jsonb_build_object('success',false,'error','Choose an available primary learning track.'); END IF;
 IF EXISTS(SELECT 1 FROM public.recode_participants WHERE event_id=v_event_id AND lower(email)=v_email AND registration_status<>'cancelled') THEN RETURN jsonb_build_object('success',false,'error','This email is already registered for Recode 1.0.'); END IF;
 IF EXISTS(SELECT 1 FROM unnest(v_other) sid LEFT JOIN public.recode_skill_options s ON s.id=sid AND s.active=true WHERE s.id IS NULL) THEN RETURN jsonb_build_object('success',false,'error','One of the selected learning tracks is unavailable.'); END IF;
 INSERT INTO public.recode_participants(event_id,full_name,email,phone,department,institution,skill_level,primary_skill_id,other_skill_ids,expectations,photo_path,registration_status)
 VALUES(v_event_id,v_name,v_email,trim(p_phone),trim(p_department),nullif(trim(coalesce(p_institution,'')),''),p_skill_level,p_primary_skill_id,v_other,trim(p_expectations),NULL,'pending')
 RETURNING id,registration_code INTO v_participant_id,v_registration_code;
 INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary) VALUES(v_participant_id,p_primary_skill_id,true) ON CONFLICT(participant_id,skill_id) DO NOTHING;
 INSERT INTO public.recode_participant_interests(participant_id,skill_id,is_primary) SELECT v_participant_id,sid,false FROM unnest(v_other) sid WHERE sid<>p_primary_skill_id ON CONFLICT(participant_id,skill_id) DO NOTHING;
 RETURN jsonb_build_object('success',true,'registration_code',v_registration_code,'status','pending');
EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('success',false,'error','This email is already registered for Recode 1.0.');
END;
$$;
REVOKE ALL ON FUNCTION public.register_recode_participant(text,text,text,text,text,text,uuid,uuid[],text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_recode_participant(text,text,text,text,text,text,uuid,uuid[],text,text) TO anon,authenticated;

CREATE OR REPLACE FUNCTION public.bootstrap_recode_owner()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,auth,pg_temp
AS $$
DECLARE v_uid uuid:=auth.uid();v_email text;
BEGIN
 IF v_uid IS NULL THEN RETURN jsonb_build_object('success',false,'error','Sign in first.'); END IF;
 SELECT lower(email) INTO v_email FROM auth.users WHERE id=v_uid;
 IF v_email<>'emelieokonkwo16@gmail.com' THEN RETURN jsonb_build_object('success',false,'error','This account is not authorised to create the Recode owner profile.'); END IF;
 IF EXISTS(SELECT 1 FROM public.recode_admins) THEN RETURN jsonb_build_object('success',false,'error','Owner setup has already been completed.'); END IF;
 INSERT INTO public.recode_admins(user_id,email,role) VALUES(v_uid,v_email,'owner');
 RETURN jsonb_build_object('success',true);
EXCEPTION WHEN unique_violation THEN RETURN jsonb_build_object('success',false,'error','Owner profile already exists.');
END;
$$;
REVOKE ALL ON FUNCTION public.bootstrap_recode_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bootstrap_recode_owner() TO authenticated;
