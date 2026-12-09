-- Coach specification §4.6: one place an admin can see who signed in, from
-- which device, and what changed. Append-only: written by the database's own
-- functions and triggers, read by admins, never edited by anyone.

create table public.activity_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid references public.profiles (id) on delete set null,
  login_id text,
  event text not null check (event in (
    'login', 'logout', 'login_failed', 'password_changed', 'password_reset',
    'account_locked', 'account_unlocked', 'score_changed'
  )),
  device_id text check (device_id is null or length(device_id) <= 100),
  detail jsonb not null default '{}'::jsonb
);

create index activity_log_at_idx on public.activity_log (at desc);
create index activity_log_user_at_idx on public.activity_log (user_id, at desc);
create index activity_log_event_idx on public.activity_log (event, at desc);

alter table public.activity_log enable row level security;

create policy "Admins read the activity log" on public.activity_log
  for select to authenticated using ((select private.is_admin()));

revoke all on public.activity_log from anon, authenticated;
grant select on public.activity_log to authenticated;

-- The one way anything gets in. Not callable from outside.
create function private.log_activity(
  p_event text,
  p_login_id text,
  p_user_id uuid default null,
  p_device_id text default null,
  p_detail jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.activity_log (event, login_id, user_id, device_id, detail)
  values (
    p_event,
    p_login_id,
    coalesce(p_user_id, (select p.id from public.profiles p where p.login_id = p_login_id)),
    left(p_device_id, 100),
    coalesce(p_detail, '{}'::jsonb)
  );
$$;

revoke execute on function private.log_activity(text, text, uuid, text, jsonb) from public, anon, authenticated;

-- Wrong passwords, and the lock that the fifth one causes.
create or replace function public.record_login_failure(p_login_id text, p_device_id text default null)
returns table (locked_until timestamptz, attempts_left integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_login text := lower(trim(p_login_id));
begin
  if length(v_login) not between 1 and 64 then
    return query select null::timestamptz, 5;
    return;
  end if;
  if (select s.locked_until from public.login_gate_status(v_login) s) is null then
    insert into public.login_attempts (login_id, kind, device_id)
    values (v_login, 'failure', left(p_device_id, 100));
    perform private.log_activity('login_failed', v_login, null, p_device_id);
    if (select s.locked_until from public.login_gate_status(v_login) s) is not null then
      perform private.log_activity('account_locked', v_login, null, p_device_id);
    end if;
  end if;
  return query select s.locked_until, s.attempts_left from public.login_gate_status(v_login) s;
end;
$$;

create or replace function public.record_login_success(p_login_id text, p_device_id text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_login text := lower(trim(p_login_id));
begin
  if (select auth.uid()) is null
     or not exists (
       select 1 from public.profiles p where p.id = (select auth.uid()) and p.login_id = v_login
     ) then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;
  insert into public.login_attempts (login_id, kind, device_id)
  values (v_login, 'success', left(p_device_id, 100));
  perform private.log_activity('login', v_login, (select auth.uid()), p_device_id);
end;
$$;

-- Sign-out is reported by the phone when it can; it never blocks signing out.
create function public.record_logout(p_device_id text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;
  perform private.log_activity(
    'logout',
    (select p.login_id from public.profiles p where p.id = (select auth.uid())),
    (select auth.uid()),
    p_device_id
  );
end;
$$;

revoke execute on function public.record_logout(text) from public, anon;
grant execute on function public.record_logout(text) to authenticated;

create or replace function public.admin_unlock_account(p_login_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_login text := lower(trim(p_login_id));
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can unlock an account' using errcode = 'insufficient_privilege';
  end if;
  insert into public.login_attempts (login_id, kind) values (v_login, 'unlock');
  -- The entry names the admin who acted; the coach is in login_id.
  perform private.log_activity(
    'account_unlocked', v_login, (select auth.uid()), null,
    jsonb_build_object('login_id', v_login)
  );
end;
$$;

create or replace function public.resolve_password_reset(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_login text;
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can resolve a reset request' using errcode = 'insufficient_privilege';
  end if;
  update public.password_reset_requests
  set status = 'resolved', resolved_by = (select auth.uid()), resolved_at = now()
  where id = p_id and status = 'pending'
  returning login_id into v_login;
  if v_login is not null then
    perform private.log_activity(
      'password_reset', v_login, (select auth.uid()), null,
      jsonb_build_object('login_id', v_login)
    );
  end if;
end;
$$;

create or replace function private.clear_must_change_password()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set must_change_password = false where id = new.id;
  perform private.log_activity(
    'password_changed',
    (select p.login_id from public.profiles p where p.id = new.id),
    new.id
  );
  return null;
end;
$$;

-- Every row of the corrections audit trail is also a score change here.
create function private.mirror_correction_to_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.log_activity(
    'score_changed',
    (select p.login_id from public.profiles p where p.id = new.corrected_by),
    new.corrected_by,
    null,
    jsonb_build_object(
      'session_id', new.session_id,
      'round_no', new.round_no,
      'end_no', new.end_no,
      'arrow_no', new.arrow_no,
      'old_value', new.old_value,
      'new_value', new.new_value
    )
  );
  return null;
end;
$$;

revoke execute on function private.mirror_correction_to_activity() from public, anon, authenticated;

create trigger arrow_corrections_to_activity
  after insert on public.arrow_corrections
  for each row execute function private.mirror_correction_to_activity();
