-- Coach specification §10: edits to a submitted round are logged, and after
-- the session is submitted a coach can only ask for a correction that an
-- admin approves. Runs against the seeded local database; rolls back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

\set admin_id '00000000-0000-4000-8000-000000000001'
\set coach_a '00000000-0000-4000-8000-000000000002'
\set coach_b '00000000-0000-4000-8000-000000000003'
\set sess '44444444-4444-4444-8444-4444444444c1'
\set rnd '44444444-4444-4444-8444-4444444444c2'
\set end1 '44444444-4444-4444-8444-4444444444c3'
\set end2 '44444444-4444-4444-8444-4444444444c4'
\set arrow1 '44444444-4444-4444-8444-4444444444c5'
\set arrow2 '44444444-4444-4444-8444-4444444444c6'
\set req '44444444-4444-4444-8444-4444444444c7'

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

select pg_temp.act_as(:'coach_a', 'scorer');

insert into public.sessions (id, athlete_id, scorer_id, session_type, venue)
select :'sess', a.id, :'coach_a', 'training', 'outdoor'
from public.athletes a where a.is_active limit 1;
insert into public.rounds (id, session_id, round_no, distance_id, target_face_id, arrows_per_end, planned_ends)
select :'rnd', :'sess', 1, (select id from public.distances limit 1),
       (select id from public.target_faces limit 1), 3, 6;
insert into public.ends (id, round_id, end_no) values (:'end1', :'rnd', 1), (:'end2', :'rnd', 2);
insert into public.arrows (id, end_id, arrow_no, value) values
  (:'arrow1', :'end1', 1, '9'), (:'arrow2', :'end2', 1, '8');

-- An unsubmitted end is free to change and leaves no trail.
update public.arrows set value = '7' where id = :'arrow2';
select pg_temp.act_as(:'admin_id', 'admin');
select is(
  (select count(*)::int from public.arrow_corrections where session_id = :'sess'), 0,
  'changing an arrow before its round is submitted is not logged'
);

-- Submit round 1, reopen it, change an arrow.
select pg_temp.act_as(:'coach_a', 'scorer');
update public.ends set submitted_at = now() where id = :'end1';
select is(
  (select was_submitted from public.ends where id = :'end1'), true,
  'submitting marks the end as once submitted'
);
select throws_ok(
  format($$ update public.ends set submitted_at = null where id = %L $$, :'end1'),
  '23514', null, 'reopening a submitted round needs a reason'
);
select lives_ok(
  format($$ update public.ends set submitted_at = null, reopen_reason = 'Misread the 9'
            where id = %L $$, :'end1'),
  'a coach reopens a submitted round with a reason'
);
select is(
  (select was_submitted from public.ends where id = :'end1'), true,
  'reopening does not forget it was submitted'
);
update public.arrows set value = '10' where id = :'arrow1';
select pg_temp.act_as(:'admin_id', 'admin');
select results_eq(
  format($$ select old_value, new_value, reason, corrected_by::text
            from public.arrow_corrections where session_id = %L $$, :'sess'),
  format($$ values ('9', '10', 'Misread the 9', %L) $$, :'coach_a'),
  'the change is logged with old and new value, reason and who'
);
select pg_temp.act_as(:'coach_a', 'scorer');
insert into public.arrows (end_id, arrow_no, value) values (:'end1', 2, 'X');
select pg_temp.act_as(:'admin_id', 'admin');
select is(
  (select count(*)::int from public.arrow_corrections where session_id = :'sess'), 2,
  'an arrow added to a reopened round is logged too'
);

-- Submit the session, then ask for a correction.
select pg_temp.act_as(:'coach_a', 'scorer');
update public.sessions set status = 'completed', completed_at = now() where id = :'sess';

select lives_ok(
  format($$ insert into public.correction_requests (id, session_id, arrow_id, proposed_value, reason)
            values (%L, %L, %L, '9', 'Wrong value keyed') $$, :'req', :'sess', :'arrow1'),
  'a coach requests a correction with a reason'
);
select throws_ok(
  format($$ insert into public.correction_requests (session_id, arrow_id, proposed_value, reason)
            values (%L, %L, '9', '') $$, :'sess', :'arrow2'),
  '23514', null, 'a request needs a reason'
);
select throws_ok(
  format($$ insert into public.correction_requests (session_id, arrow_id, proposed_value, reason)
            values (%L, %L, '8', 'Again') $$, :'sess', :'arrow1'),
  '23505', null, 'one open request per arrow'
);
select throws_ok(
  format($$ select public.decide_correction_request(%L, true, null) $$, :'req'),
  '42501', null, 'a coach cannot decide a request'
);

select pg_temp.act_as(:'coach_b', 'scorer');
select is(
  (select count(*)::int from public.correction_requests), 0,
  'another coach does not see the request'
);

select pg_temp.act_as(:'admin_id', 'admin');
select lives_ok(
  format($$ select public.decide_correction_request(%L, true, 'Checked the card') $$, :'req'),
  'an admin approves it'
);
select is(
  (select value from public.arrows where id = :'arrow1'), '9',
  'the arrow has the requested value'
);
select results_eq(
  format($$ select old_value, new_value, reason from public.arrow_corrections
            where session_id = %L and old_value = '10' $$, :'sess'),
  $$ values ('10', '9', 'Wrong value keyed') $$,
  'the approval is logged with the coach''s reason'
);
select is(
  (select status from public.correction_requests where id = :'req'), 'approved',
  'the request is marked approved'
);

select * from finish();
rollback;
