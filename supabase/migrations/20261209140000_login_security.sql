-- Coach specification §4: lockout after repeated wrong passwords, a password
-- change at first login, and a password reset request queue. Also the coach
-- contact details the admin records when adding a coach (§4.2).
--
-- Lockout is enforced for sign-ins made through SSAIT_Scorekeeper. Supabase
-- Auth itself does not count attempts per account, so a client talking to it
-- directly is limited only by its own rate limits.

-- ---------------------------------------------------------------------------
-- Coach contact details
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column phone text check (phone is null or length(trim(phone)) between 5 and 32),
  add column email text check (email is null or email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  add column bow_discipline_id smallint references public.events (id),
  add column must_change_password boolean not null default false;

create index profiles_bow_discipline_id_idx on public.profiles (bow_discipline_id);

-- A temporary password must be replaced before anything can be read.
create or replace function private.is_active_scorer()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'scorer', false)
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.is_active and not p.must_change_password
    );
$$;

-- Changing the password, by the user or by an admin, clears the flag; an
-- admin who sets a temporary password raises it again straight afterwards.
create function private.clear_must_change_password()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set must_change_password = false where id = new.id;
  return null;
end;
$$;

revoke execute on function private.clear_must_change_password() from public, anon, authenticated;

create trigger users_password_changed
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function private.clear_must_change_password();

create function public.my_account_state()
returns table (must_change_password boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.must_change_password from public.profiles p where p.id = (select auth.uid());
$$;

revoke execute on function public.my_account_state() from public, anon;
grant execute on function public.my_account_state() to authenticated;

-- ---------------------------------------------------------------------------
-- Lockout
-- ---------------------------------------------------------------------------

create table public.login_attempts (
  id bigint generated always as identity primary key,
  login_id text not null,
  kind text not null check (kind in ('failure', 'success', 'unlock')),
  device_id text check (device_id is null or length(device_id) <= 100),
  attempted_at timestamptz not null default now()
);

create index login_attempts_login_idx on public.login_attempts (login_id, attempted_at desc);

alter table public.login_attempts enable row level security;
revoke all on public.login_attempts from anon, authenticated;

-- Where an account stands: when it unlocks (null if it is not locked) and
-- how many wrong passwords it can still take.
create function public.login_gate_status(p_login_id text)
returns table (locked_until timestamptz, attempts_left integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_login text := lower(trim(p_login_id));
  v_reset timestamptz;
  v_latest timestamptz;
  v_count integer;
begin
  select max(attempted_at) into v_reset
  from public.login_attempts
  where login_id = v_login and kind in ('success', 'unlock');

  select max(attempted_at) into v_latest
  from public.login_attempts
  where login_id = v_login and kind = 'failure'
    and attempted_at > coalesce(v_reset, '-infinity');

  -- A run of failures counts for fifteen minutes after the last one.
  if v_latest is null or v_latest + interval '15 minutes' <= now() then
    return query select null::timestamptz, 5;
    return;
  end if;

  select count(*)::int into v_count
  from public.login_attempts
  where login_id = v_login and kind = 'failure'
    and attempted_at > greatest(coalesce(v_reset, '-infinity'), v_latest - interval '15 minutes');

  return query select
    case when v_count >= 5 then v_latest + interval '15 minutes' end,
    greatest(5 - v_count, 0);
end;
$$;

revoke execute on function public.login_gate_status(text) from public;
grant execute on function public.login_gate_status(text) to anon, authenticated;

-- A wrong password. While the account is locked nothing is added, so
-- guessing cannot stretch the lock. Answers with the new standing.
create function public.record_login_failure(p_login_id text, p_device_id text default null)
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
  end if;
  return query select s.locked_until, s.attempts_left from public.login_gate_status(v_login) s;
end;
$$;

revoke execute on function public.record_login_failure(text, text) from public;
grant execute on function public.record_login_failure(text, text) to anon, authenticated;

-- A real sign-in, recorded by the signed-in user for their own account only,
-- so nobody can wipe someone else's failures.
create function public.record_login_success(p_login_id text, p_device_id text default null)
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
end;
$$;

revoke execute on function public.record_login_success(text, text) from public, anon;
grant execute on function public.record_login_success(text, text) to authenticated;

create function public.admin_unlock_account(p_login_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can unlock an account' using errcode = 'insufficient_privilege';
  end if;
  insert into public.login_attempts (login_id, kind)
  values (lower(trim(p_login_id)), 'unlock');
end;
$$;

revoke execute on function public.admin_unlock_account(text) from public, anon;
grant execute on function public.admin_unlock_account(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Forgot password
-- ---------------------------------------------------------------------------

create table public.password_reset_requests (
  id uuid primary key default gen_random_uuid(),
  login_id text not null,
  status text not null default 'pending' check (status in ('pending', 'resolved')),
  requested_at timestamptz not null default now(),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz
);

create unique index password_reset_requests_one_open
  on public.password_reset_requests (login_id) where status = 'pending';
create index password_reset_requests_resolved_by_idx
  on public.password_reset_requests (resolved_by);

alter table public.password_reset_requests enable row level security;

create policy "Admins read reset requests" on public.password_reset_requests
  for select to authenticated using ((select private.is_admin()));

revoke all on public.password_reset_requests from anon, authenticated;
grant select on public.password_reset_requests to authenticated;

-- Answers the same whether or not the login exists, so it cannot be used to
-- find out who has an account.
create function public.request_password_reset(p_login_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_login text := lower(trim(p_login_id));
begin
  if exists (select 1 from public.profiles p where p.login_id = v_login and p.is_active) then
    insert into public.password_reset_requests (login_id) values (v_login)
    on conflict do nothing;
  end if;
end;
$$;

revoke execute on function public.request_password_reset(text) from public;
grant execute on function public.request_password_reset(text) to anon, authenticated;

create function public.resolve_password_reset(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can resolve a reset request' using errcode = 'insufficient_privilege';
  end if;
  update public.password_reset_requests
  set status = 'resolved', resolved_by = (select auth.uid()), resolved_at = now()
  where id = p_id and status = 'pending';
end;
$$;

revoke execute on function public.resolve_password_reset(uuid) from public, anon;
grant execute on function public.resolve_password_reset(uuid) to authenticated;
