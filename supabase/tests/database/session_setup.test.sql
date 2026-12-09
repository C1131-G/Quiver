-- Coach specification §6: the admin fills in a session's time, bow type,
-- submission mode, arrow order, target positions and coaches, then
-- publishes it. Runs against the seeded local database; rolls back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

\set admin_id '00000000-0000-4000-8000-000000000001'
\set coach_id '00000000-0000-4000-8000-000000000002'
\set other_coach_id '00000000-0000-4000-8000-000000000003'
\set plan_id '88888888-8888-4888-8888-888888888801'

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

create function pg_temp.rounds() returns jsonb language sql as $$
  select '[{"distance_id": null, "target_face_id": null, "arrows_per_end": 6, "planned_ends": 6}]'::jsonb
$$;

select pg_temp.act_as(:'admin_id', 'admin');

select is(
  public.save_session_template(
    :'plan_id', 'Morning', '2026-12-09', 'training', 'outdoor', pg_temp.rounds(),
    (select ids from picked),
    jsonb_build_object(
      'start_time', '07:30', 'session_count', 2,
      'submission_mode', 'round_wise', 'arrow_order', 'as_entered'
    ),
    array[:'coach_id'::uuid, :'other_coach_id'::uuid],
    jsonb_build_object(((select ids from picked))[1], '5A')
  ),
  :'plan_id'::uuid,
  'an admin saves the full setup'
);
select results_eq(
  format($$ select time_of_day, session_count::int, submission_mode::text, arrow_order::text
            from public.session_templates where id = %L $$, :'plan_id'),
  $$ values ('FN', 2, 'round_wise', 'as_entered') $$,
  'time of day is derived from the start time; mode and order are stored'
);
select is(
  (select count(*)::int from public.session_template_coaches where template_id = :'plan_id'),
  2,
  'both coaches are assigned'
);
select is(
  (select target_position from public.session_template_athletes
   where template_id = :'plan_id' and athlete_id = (select ids[1] from picked)),
  '5A',
  'a target position is stored per athlete'
);
select is(
  (select published_at is null from public.session_templates where id = :'plan_id'),
  true,
  'a template is a draft until it is published'
);

select public.save_session_template(
  :'plan_id', 'Morning', '2026-12-09', 'training', 'outdoor', pg_temp.rounds(),
  (select ids from picked), jsonb_build_object('publish', true),
  array[:'coach_id'::uuid], '{}'::jsonb
);
select is(
  (select published_at is not null from public.session_templates where id = :'plan_id'),
  true,
  'publish sets published_at'
);
select is(
  (select count(*)::int from public.session_template_coaches where template_id = :'plan_id'),
  1,
  'saving again replaces the coach list'
);
select is(
  (select time_of_day from public.session_templates where id = :'plan_id'),
  null,
  'no start time means no time of day'
);

select throws_ok(
  format($$ select public.save_session_template(%L, 'X', '2026-12-09', 'training', 'outdoor',
    pg_temp.rounds(), (select ids from picked), '{}'::jsonb, '{}'::uuid[],
    jsonb_build_object(((select ids from picked))[1], '5E')) $$, :'plan_id'),
  '23514', null, 'a target position outside 1-999 + A-D is rejected'
);
select throws_ok(
  format($$ select public.save_session_template(%L, 'X', '2026-12-09', 'training', 'outdoor',
    pg_temp.rounds(), (select ids from picked), jsonb_build_object('session_count', 0),
    '{}'::uuid[], '{}'::jsonb) $$, :'plan_id'),
  '23514', null, 'zero sessions is rejected'
);
select throws_ok(
  format($$ select public.save_session_template(%L, 'X', '2026-12-09', 'training', 'outdoor',
    pg_temp.rounds(), (select ids from picked), '{}'::jsonb, array[%L::uuid], '{}'::jsonb) $$,
    :'plan_id', :'admin_id'),
  '23514', null, 'only an active coach can be assigned'
);

select pg_temp.act_as(:'coach_id', 'scorer');
select throws_ok(
  format($$ select public.save_session_template(%L, 'X', '2026-12-09', 'training', 'outdoor',
    pg_temp.rounds(), (select ids from picked), '{}'::jsonb, '{}'::uuid[], '{}'::jsonb) $$, :'plan_id'),
  '42501', null, 'a coach cannot plan sessions'
);
select is(
  (select count(*)::int from public.session_template_coaches),
  1,
  'a coach reads only their own assignments'
);
select throws_ok(
  format($$ insert into public.session_template_coaches values (%L, %L) $$, :'plan_id', :'coach_id'),
  '42501', null, 'a coach cannot assign themselves'
);

select * from finish();
rollback;
