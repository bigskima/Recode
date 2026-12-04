DO $$
DECLARE
  v_uid uuid;
  v_email text;
BEGIN
  SELECT u.id,lower(u.email)
    INTO v_uid,v_email
  FROM auth.users u
  WHERE lower(u.email)='okonkwonath1@gmail.com'
    AND u.email_confirmed_at IS NOT NULL
  LIMIT 1;

  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'The verified account okonkwonath1@gmail.com must exist before administrator access is assigned.';
  END IF;

  INSERT INTO public.recode_admins(user_id,email,role)
  VALUES(v_uid,v_email,'owner')
  ON CONFLICT(user_id) DO UPDATE
    SET email=EXCLUDED.email,role='owner';

  DELETE FROM public.recode_admins
  WHERE user_id<>v_uid;
END;
$$;

CREATE OR REPLACE FUNCTION public.bootstrap_recode_owner()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_existing_owner uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success',false,'error','Sign in first.');
  END IF;

  SELECT lower(u.email) INTO v_email
  FROM auth.users u
  WHERE u.id=v_uid AND u.email_confirmed_at IS NOT NULL;

  IF v_email IS DISTINCT FROM 'okonkwonath1@gmail.com' THEN
    RETURN jsonb_build_object('success',false,'error','This account is not authorised to manage the RECODE event.');
  END IF;

  SELECT a.user_id INTO v_existing_owner
  FROM public.recode_admins a
  WHERE a.role='owner'
  LIMIT 1;

  IF v_existing_owner IS NOT NULL AND v_existing_owner<>v_uid THEN
    RETURN jsonb_build_object('success',false,'error','RECODE already has an owner account.');
  END IF;

  INSERT INTO public.recode_admins(user_id,email,role)
  VALUES(v_uid,v_email,'owner')
  ON CONFLICT(user_id) DO UPDATE SET email=EXCLUDED.email,role='owner';

  RETURN jsonb_build_object('success',true,'role','owner','email',v_email);
END;
$function$;

REVOKE ALL ON FUNCTION public.bootstrap_recode_owner() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.bootstrap_recode_owner() TO authenticated;
