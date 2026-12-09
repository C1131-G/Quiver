-- An admin can change a session's status and read the log of it; nobody can
-- write the log directly, and scorers can do neither.
begin;
create extension if not exists pgtap with schema extensions;

select plan(6);

\set admin_id '00000000-0000-4000-8000-000000000001'
\set scorer_id '00000000-0000-4000-8000-000000000002'

create function pg_temp.act_as(p_id uuid, p_role text)
returns void
language sql
as $$
  select
    set_config('role', 'authenticated', true),
    set_config(
      'request.jwt.claims',
      json_build_object(
        'sub', p_id,
        'role', 'authenticated',
        'app_metadata', json_build_object('role', p_role)
      )::text,
      true
    );
$$;

-- The seed holds no open session, so the test makes its own.
insert into public.sessions (id, athlete_id, scorer_id, session_type, venue)
select '66666666-6666-4666-8666-666666666601', a.id, :'scorer_id', 'training', 'outdoor'
from public.athletes a limit 1;
create temp table target as
select id from public.sessions
where id = '66666666-6666-4666-8666-666666666601';
grant select on target to authenticated;

select pg_temp.act_as(:'admin_id', 'admin');

select lives_ok(
  format(
    $$ select public.admin_set_session_status(%L, 'completed', 'Checked') $$,
    (select id from target)
  ),
  'an admin changes a session status'
);
select is(
  (select status::text from public.sessions where id = (select id from target)),
  'completed',
  'the session has the new status'
);
select is(
  (select changed_by from public.session_status_changes
   where session_id = (select id from target)),
  :'admin_id'::uuid,
  'the admin reads who changed it'
);
select throws_ok(
  format(
    $$ insert into public.session_status_changes
         (session_id, old_status, new_status, reason)
       values (%L, 'completed', 'in_progress', 'Forged') $$,
    (select id from target)
  ),
  '42501',
  null,
  'nobody writes the log directly'
);

select pg_temp.act_as(:'scorer_id', 'scorer');

select throws_ok(
  format(
    $$ select public.admin_set_session_status(%L, 'in_progress', 'Reopen') $$,
    (select id from target)
  ),
  '42501',
  'Only an admin can change a session status',
  'a scorer cannot change a status'
);
select is(
  (select count(*) from public.session_status_changes),
  0::bigint,
  'a scorer reads none of the log'
);

select * from finish();
rollback;
