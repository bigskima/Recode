alter table public.recode_event_days
  add column if not exists test_qr_token uuid not null default gen_random_uuid();

create table if not exists public.recode_test_attendance (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.recode_events(id) on delete cascade,
  event_day_id uuid not null references public.recode_event_days(id) on delete cascade,
  participant_id uuid not null references public.recode_participants(id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  checked_in_by uuid references auth.users(id) on delete set null,
  checkin_method text not null default 'test_scan',
  unique (event_day_id, participant_id)
);

create index if not exists recode_test_attendance_event_day_idx
  on public.recode_test_attendance(event_id, event_day_id, checked_in_at desc);

alter table public.recode_test_attendance enable row level security;
revoke all on public.recode_test_attendance from anon, public;
grant select on public.recode_test_attendance to authenticated;

drop policy if exists "Admins view RECODE test attendance" on public.recode_test_attendance;
create policy "Admins view RECODE test attendance"
  on public.recode_test_attendance
  for select to authenticated
  using (exists (
    select 1 from public.recode_admins a
    where a.user_id = (select auth.uid())
  ));

create or replace function public.checkin_my_recode_test_attendance(p_qr_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_day_id uuid;
  v_event_id uuid;
  v_day_number smallint;
  v_event_date date;
  v_participant_id uuid;
  v_status text;
  v_checked timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('success', false, 'error', 'Sign in to run the RECODE test scan.');
  end if;

  select d.id, d.event_id, d.day_number, d.event_date
    into v_day_id, v_event_id, v_day_number, v_event_date
  from public.recode_event_days d
  join public.recode_events e on e.id = d.event_id
  where d.test_qr_token::text = trim(coalesce(p_qr_token, ''))
    and e.slug = 'recode-1-0';

  if v_day_id is null then
    return jsonb_build_object('success', false, 'error', 'This is not a valid RECODE test QR. Ask an administrator for the test code.');
  end if;

  select p.id, p.registration_status
    into v_participant_id, v_status
  from public.recode_participants p
  where p.event_id = v_event_id
    and p.account_user_id = v_uid
  limit 1
  for update;

  if v_participant_id is null then
    return jsonb_build_object('success', false, 'error', 'No RECODE registration is linked to this signed-in account.');
  end if;

  if v_status <> 'confirmed' then
    return jsonb_build_object('success', false, 'error', 'Your registration is not confirmed. Please contact the RECODE team.');
  end if;

  insert into public.recode_test_attendance(event_id, event_day_id, participant_id, checked_in_by, checkin_method)
  values (v_event_id, v_day_id, v_participant_id, v_uid, 'test_scan')
  on conflict (event_day_id, participant_id) do nothing
  returning checked_in_at into v_checked;

  if not found then
    select a.checked_in_at into v_checked
    from public.recode_test_attendance a
    where a.event_day_id = v_day_id and a.participant_id = v_participant_id;
    return jsonb_build_object('success', true, 'test_mode', true, 'already_checked_in', true,
      'day_number', v_day_number, 'event_date', v_event_date, 'checked_in_at', v_checked);
  end if;

  return jsonb_build_object('success', true, 'test_mode', true, 'already_checked_in', false,
    'day_number', v_day_number, 'event_date', v_event_date, 'checked_in_at', v_checked);
end;
$function$;

revoke all on function public.checkin_my_recode_test_attendance(text) from public, anon;
grant execute on function public.checkin_my_recode_test_attendance(text) to authenticated;