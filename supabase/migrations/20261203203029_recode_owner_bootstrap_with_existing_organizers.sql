CREATE OR REPLACE FUNCTION public.bootstrap_recode_owner()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
  v_existing_owner uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Sign in first.');
  END IF;

  SELECT lower(u.email) INTO v_email
  FROM auth.users u
  WHERE u.id = v_uid;

  IF v_email IS DISTINCT FROM 'emelieokonkwo16@gmail.com' THEN
    RETURN jsonb_build_object('success', false, 'error', 'This account is not authorised to create the Recode owner profile.');
  END IF;

  SELECT a.user_id INTO v_existing_owner
  FROM public.recode_admins a
  WHERE a.role = 'owner'
  LIMIT 1;

  IF v_existing_owner IS NOT NULL AND v_existing_owner <> v_uid THEN
    RETURN jsonb_build_object('success', false, 'error', 'Recode already has an owner account.');
  END IF;

  INSERT INTO public.recode_admins(user_id, email, role)
  VALUES (v_uid, v_email, 'owner')
  ON CONFLICT (user_id) DO UPDATE
    SET email = EXCLUDED.email,
        role = 'owner';

  RETURN jsonb_build_object('success', true, 'role', 'owner', 'email', v_email);
END;
$$;

REVOKE ALL ON FUNCTION public.bootstrap_recode_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bootstrap_recode_owner() TO authenticated;
