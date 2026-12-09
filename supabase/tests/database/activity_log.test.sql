-- Coach specification §4.6: an append-only activity log that only admins can
-- read, written by the database itself. Runs against the seeded local
-- database; rolls back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(17);

\set admin_id '00000000-0000-4000-8000-000000000001'
\set coach_a '00000000-0000-4000-8000-000000000002'

create function pg_temp.act_as(p_id uuid, p_role text)
returns void
language sql
as $$
  select
    set_config('role', 'authenticated', true),
    set_config(
      'request.jwt.claims',
      json_build_object(
        'sub', p_id, 'role', 'authenticated',
        'app_metadata', json_build_object('role', p_role)
      )::text,
      true
    );
$$;
create function pg_temp.act_as_anon()
returns void
language sql
as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '', true);
$$;
create function pg_temp.act_as_owner()
returns void
language sql
as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;

select pg_temp.act_as_owner();
delete from public.activity_log;

-- A wrong password is logged with the device.
select pg_temp.act_as_anon();
select public.record_login_failure('scorer1', 'phone-9');
select pg_temp.act_as_owner();
select is(
  (select count(*)::int from public.activity_log
   where event = 'login_failed' and login_id = 'scorer1' and device_id = 'phone-9'),
  1, 'a wrong password is logged with its device'
);

-- The fifth one also records the lock, once.
select pg_temp.act_as_anon();
select public.record_login_failure('scorer1', 'phone-9') from generate_series(1, 6);
select pg_temp.act_as_owner();
select is(
  (select count(*)::int from public.activity_log
   where event = 'login_failed' and login_id = 'scorer1'),
  5, 'only counted attempts are logged'
);
select is(
  (select count(*)::int from public.activity_log
   where event = 'account_locked' and login_id = 'scorer1'),
  1, 'the lock is logged once'
);

-- Admin unlock.
select pg_temp.act_as(:'admin_id', 'admin');
select public.admin_unlock_account('scorer1');
select pg_temp.act_as_owner();
select is(
  (select user_id from public.activity_log
   where event = 'account_unlocked' and login_id = 'scorer1'),
  :'admin_id'::uuid, 'an unlock names the admin who did it'
);

-- Sign-in and sign-out.
select pg_temp.act_as(:'coach_a', 'scorer');
select public.record_login_success((select login_id from public.profiles where id = :'coach_a'), 'phone-1');
select public.record_logout('phone-1');
select pg_temp.act_as_owner();
select is(
  (select count(*)::int from public.activity_log
   where user_id = :'coach_a' and event in ('login', 'logout') and device_id = 'phone-1'),
  2, 'sign-in and sign-out are logged with the device'
);

-- A sign-out made offline is reported at the next sign-in with its real time.
select pg_temp.act_as(:'coach_a', 'scorer');
select public.record_logout('phone-2', now() - interval '2 days');
select public.record_logout('phone-3', now() + interval '1 day');
select public.record_logout('phone-4', now() - interval '90 days');
select pg_temp.act_as_owner();
select ok(
  (select at < now() - interval '47 hours' and detail ->> 'reported_late' = 'true'
   from public.activity_log where device_id = 'phone-2' and event = 'logout'),
  'a late report keeps the time of the sign-out and says it was late'
);
select ok(
  (select at <= now() and detail ->> 'reported_late' is null
   from public.activity_log where device_id = 'phone-3' and event = 'logout'),
  'a time in the future is not believed'
);
select ok(
  (select at > now() - interval '1 minute'
   from public.activity_log where device_id = 'phone-4' and event = 'logout'),
  'a time older than 30 days is not believed'
);

-- Password change and reset.
update auth.users set encrypted_password = encrypted_password || 'x' where id = :'coach_a';
select is(
  (select count(*)::int from public.activity_log
   where user_id = :'coach_a' and event = 'password_changed'),
  1, 'a password change is logged'
);
insert into public.password_reset_requests (login_id)
values ((select login_id from public.profiles where id = :'coach_a'));
select pg_temp.act_as(:'admin_id', 'admin');
select public.resolve_password_reset(
  (select id from public.password_reset_requests where status = 'pending' limit 1)
);
select pg_temp.act_as_owner();
select is(
  (select count(*)::int from public.activity_log where event = 'password_reset'),
  1, 'resolving a reset request is logged'
);

-- Score changes are mirrored from the corrections audit trail.
insert into public.arrow_corrections (session_id, round_no, end_no, arrow_no, old_value, new_value, corrected_by)
values ((select id from public.sessions limit 1), 1, 1, 1, '9', '10', :'admin_id');
select is(
  (select detail ->> 'new_value' from public.activity_log where event = 'score_changed'),
  '10', 'a score correction appears in the activity log'
);

-- Access.
select pg_temp.act_as(:'coach_a', 'scorer');
select is(
  (select count(*)::int from public.activity_log), 0,
  'a coach reads nothing'
);
select throws_ok(
  $$ insert into public.activity_log (event) values ('login') $$,
  '42501', null, 'a coach cannot write'
);
select pg_temp.act_as(:'admin_id', 'admin');
select cmp_ok(
  (select count(*)::int from public.activity_log), '>', 5,
  'an admin reads the log'
);
select throws_ok(
  $$ insert into public.activity_log (event) values ('login') $$,
  '42501', null, 'even an admin cannot write directly'
);
select throws_ok(
  $$ update public.activity_log set login_id = 'x' $$,
  '42501', null, 'nor change an entry'
);
select throws_ok(
  $$ delete from public.activity_log $$,
  '42501', null, 'nor delete one'
);

select * from finish();
rollback;
