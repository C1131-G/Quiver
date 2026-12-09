-- Coach specification §4.4: an admin can sign a coach out everywhere, and
-- deactivating a coach keeps their past entries. Rolls back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(6);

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
create function pg_temp.act_as_owner()
returns void
language sql
as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;

select pg_temp.act_as_owner();
insert into auth.sessions (id, user_id) values (gen_random_uuid(), :'coach_a');
insert into auth.sessions (id, user_id) values (gen_random_uuid(), :'coach_a');

select pg_temp.act_as(:'coach_a'::uuid, 'scorer');
select throws_ok(
  format($$ select public.admin_sign_out_everywhere(%L) $$, :'coach_a'),
  '42501', null, 'a coach cannot sign anyone out everywhere'
);

select pg_temp.act_as(:'admin_id'::uuid, 'admin');
select lives_ok(
  format($$ select public.admin_sign_out_everywhere(%L) $$, :'coach_a'),
  'an admin signs a coach out everywhere'
);
select pg_temp.act_as_owner();
select is(
  (select count(*)::int from auth.sessions where user_id = :'coach_a'), 0,
  'every session of that coach is gone'
);

-- Deactivation keeps entries.
create temp table before_count as
  select count(*)::int as n from public.sessions where scorer_id = :'coach_a';
grant select on before_count to authenticated;
insert into public.sessions (athlete_id, scorer_id, session_type, venue)
values ((select id from public.athletes limit 1), :'coach_a', 'training', 'outdoor');
update public.profiles set is_active = false where id = :'coach_a';
select pg_temp.act_as(:'admin_id'::uuid, 'admin');
select is(
  (select count(*)::int from public.sessions where scorer_id = :'coach_a'),
  (select n + 1 from before_count),
  'a deactivated coach keeps their sessions, visible to the admin'
);
select pg_temp.act_as_owner();
select is(
  (select count(*)::int from auth.sessions where user_id = :'admin_id'), 0,
  'other accounts are untouched'
);
select is(
  (select is_active from public.profiles where id = :'coach_a'), false,
  'signing out everywhere does not deactivate by itself'
);

select * from finish();
rollback;
