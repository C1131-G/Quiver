-- Coach specification §4: lockout after 5 wrong passwords for 15 minutes,
-- first-login password change, and password reset requests. Runs against the
-- seeded local database; rolls back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(19);

\set admin_id '00000000-0000-4000-8000-000000000001'
\set coach_a '00000000-0000-4000-8000-000000000002'
\set coach_b '00000000-0000-4000-8000-000000000003'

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

-- ---------------------------------------------------------------------------
-- Lockout
-- ---------------------------------------------------------------------------

select pg_temp.act_as_anon();
select is(
  (select attempts_left from public.login_gate_status('scorer1')), 5,
  'a fresh account has five attempts'
);
select is(
  (select attempts_left from public.login_gate_status('nobody-here')), 5,
  'an unknown login looks the same, so accounts cannot be probed'
);

select public.record_login_failure('scorer1', 'phone-1');
select public.record_login_failure('scorer1', 'phone-1');
select public.record_login_failure('scorer1', 'phone-1');
select is(
  (select attempts_left from public.login_gate_status('scorer1')), 2,
  'three wrong passwords leave two attempts'
);
select public.record_login_failure('scorer1', 'phone-1');
select public.record_login_failure('scorer1', 'phone-1');
select isnt(
  (select locked_until from public.login_gate_status('scorer1')), null,
  'the fifth wrong password locks the account'
);
select cmp_ok(
  (select locked_until from public.login_gate_status('scorer1')),
  '>', now() + interval '14 minutes',
  'for about fifteen minutes'
);
select throws_ok(
  $$ select public.record_login_success('scorer1', 'phone-1') $$,
  '42501', null, 'nobody signed out can record a success'
);

-- The lock runs out by itself.
select pg_temp.act_as_owner();
update public.login_attempts set attempted_at = now() - interval '20 minutes'
where login_id = 'scorer1';
select pg_temp.act_as_anon();
select is(
  (select locked_until from public.login_gate_status('scorer1')), null,
  'the lock ends after fifteen minutes'
);
select is(
  (select attempts_left from public.login_gate_status('scorer1')), 5,
  'and the attempts come back'
);

-- An admin can unlock at once.
select public.record_login_failure('scorer2', 'phone-2')
from generate_series(1, 5);
select pg_temp.act_as(:'coach_a', 'scorer');
select throws_ok(
  $$ select public.admin_unlock_account('scorer2') $$,
  '42501', null, 'a coach cannot unlock an account'
);
select pg_temp.act_as(:'admin_id', 'admin');
select lives_ok(
  $$ select public.admin_unlock_account('scorer2') $$, 'an admin unlocks an account'
);
select pg_temp.act_as_anon();
select is(
  (select locked_until from public.login_gate_status('scorer2')), null,
  'it is unlocked immediately'
);

-- A real sign-in clears the count.
select public.record_login_failure('scorer1', 'phone-1');
select public.record_login_failure('scorer1', 'phone-1');
select pg_temp.act_as(:'coach_a', 'scorer');
select public.record_login_success('scorer1', 'phone-1');
select pg_temp.act_as_anon();
select is(
  (select attempts_left from public.login_gate_status('scorer1')), 5,
  'signing in clears earlier wrong passwords'
);
select pg_temp.act_as(:'coach_b', 'scorer');
select throws_ok(
  $$ select public.record_login_success('scorer1', 'phone-1') $$,
  '42501', null, 'a success can only be recorded for your own account'
);

-- ---------------------------------------------------------------------------
-- First-login password change
-- ---------------------------------------------------------------------------

select pg_temp.act_as_owner();
update public.profiles set must_change_password = true where id = :'coach_a';
select pg_temp.act_as(:'coach_a', 'scorer');
select is(
  (select must_change_password from public.my_account_state()), true,
  'the app can ask whether a new password is due'
);
select is(
  (select private.is_active_scorer()), false,
  'until it is changed, the account reads nothing'
);
select pg_temp.act_as_owner();
update auth.users set encrypted_password = encrypted_password || 'x' where id = :'coach_a';
select is(
  (select must_change_password from public.profiles where id = :'coach_a'), false,
  'changing the password clears the requirement'
);

-- ---------------------------------------------------------------------------
-- Forgot password
-- ---------------------------------------------------------------------------

select pg_temp.act_as_anon();
select public.request_password_reset('scorer1');
select public.request_password_reset('scorer1');
select public.request_password_reset('nobody-here');
select pg_temp.act_as(:'admin_id', 'admin');
select is(
  (select count(*)::int from public.password_reset_requests), 1,
  'one open request per account, and none for an unknown login'
);
select lives_ok(
  $$ select public.resolve_password_reset((select id from public.password_reset_requests limit 1)) $$,
  'an admin marks a request resolved'
);
select pg_temp.act_as(:'coach_b', 'scorer');
select is(
  (select count(*)::int from public.password_reset_requests), 0,
  'a coach cannot read the queue'
);

select * from finish();
rollback;
