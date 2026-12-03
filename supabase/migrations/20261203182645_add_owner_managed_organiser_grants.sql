create or replace function public.grant_recode_admin_by_email(p_email text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_user_id uuid;
  v_email text;
  v_role text;
begin
  if v_actor is null or not exists (
    select 1
    from public.recode_admins a
    where a.user_id = v_actor
      and a.role = 'owner'
  ) then
    raise exception 'Only the event owner can add organisers';
  end if;

  if p_email is null or length(trim(p_email)) = 0 then
    raise exception 'Enter an email address';
  end if;

  select u.id, u.email
    into v_user_id, v_email
  from auth.users u
  where lower(u.email) = lower(trim(p_email))
  limit 1;

  if v_user_id is null then
    return jsonb_build_object(
      'success', false,
      'code', 'account_not_found',
      'message', 'This person must create their Recode sign-in account before organiser access can be granted.'
    );
  end if;

  insert into public.recode_admins (user_id, email, role)
  values (v_user_id, v_email, 'organizer')
  on conflict (user_id) do nothing;

  select a.role into v_role
  from public.recode_admins a
  where a.user_id = v_user_id;

  return jsonb_build_object(
    'success', true,
    'email', v_email,
    'role', v_role,
    'already_admin', v_role is not null and v_role <> 'organizer'
  );
end;
$$;

revoke all on function public.grant_recode_admin_by_email(text) from public;
revoke all on function public.grant_recode_admin_by_email(text) from anon;
grant execute on function public.grant_recode_admin_by_email(text) to authenticated;