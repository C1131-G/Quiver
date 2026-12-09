-- Coach specification §12: a coach sees and starts only the published
-- sessions assigned to them. Runs against the seeded local database; rolls back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

\set admin_id '00000000-0000-4000-8000-000000000001'
\set coach_a '00000000-0000-4000-8000-000000000002'
\set coach_b '00000000-0000-4000-8000-000000000003'
\set plan_id '88888888-8888-4888-8888-888888888802'
\set draft_id '88888888-8888-4888-8888-888888888803'
\set started '99999999-9999-4999-8999-999999999998'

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

create temp table picked as
select array_agg(id order by id_no) as ids
from (select id, id_no from public.athletes where is_active order by id_no limit 2) a;
grant select on picked to authenticated;

select pg_temp.act_as(:'admin_id', 'admin');
select public.save_session_template(
  :'plan_id', 'Assigned', '2026-12-09', 'training', 'outdoor',
  '[{"arrows_per_end": 6, "planned_ends": 6}]', (select ids from picked),
  '{"publish": true}'::jsonb, array[:'coach_a'::uuid], '{}'::jsonb
);
select public.save_session_template(
  :'draft_id', 'Draft', '2026-12-09', 'training', 'outdoor',
  '[{"arrows_per_end": 6, "planned_ends": 6}]', (select ids from picked),
  '{}'::jsonb, array[:'coach_a'::uuid], '{}'::jsonb
);

select pg_temp.act_as(:'coach_a', 'scorer');
select results_eq(
  $$ select title from public.session_templates order by title $$,
  $$ values ('Assigned') $$,
  'an assigned coach sees the published plan and not the draft'
);
select is(
  (select count(*)::int from public.session_template_athletes),
  2,
  'and its athletes'
);
select lives_ok(
  format(
    $$ insert into public.sessions (id, athlete_id, scorer_id, session_type, venue, template_id)
       values (%L, (select ids[1] from picked), %L, 'training', 'outdoor', %L) $$,
    :'started', :'coach_a', :'plan_id'
  ),
  'an assigned coach starts a session from it'
);
select throws_ok(
  format(
    $$ insert into public.sessions (athlete_id, scorer_id, session_type, venue, template_id)
       values ((select ids[2] from picked), %L, 'training', 'outdoor', %L) $$,
    :'coach_a', :'draft_id'
  ),
  '42501', null, 'nor from a draft'
);

select pg_temp.act_as(:'coach_b', 'scorer');
select is(
  (select count(*)::int from public.session_templates),
  0,
  'an unassigned coach sees no plan'
);
select is(
  (select count(*)::int from public.session_template_athletes),
  0,
  'nor its athletes'
);
select throws_ok(
  format(
    $$ insert into public.sessions (athlete_id, scorer_id, session_type, venue, template_id)
       values ((select ids[2] from picked), %L, 'training', 'outdoor', %L) $$,
    :'coach_b', :'plan_id'
  ),
  '42501', null, 'and cannot start a session from it'
);

select pg_temp.act_as(:'admin_id', 'admin');
select is(
  (select count(*)::int from public.session_templates where id in (:'plan_id', :'draft_id')),
  2,
  'an admin still sees every plan'
);

select * from finish();
rollback;
