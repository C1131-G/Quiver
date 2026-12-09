-- Coach specification §7: a coach submits an end (round-wise) and picks an
-- entry mode once. Runs against the seeded local database; rolls back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(9);

\set coach_a '00000000-0000-4000-8000-000000000002'
\set coach_b '00000000-0000-4000-8000-000000000003'
\set sess '44444444-4444-4444-8444-4444444444a1'
\set rnd '44444444-4444-4444-8444-4444444444a2'
\set the_end '44444444-4444-4444-8444-4444444444a3'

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
       (select id from public.target_faces limit 1), 6, 6;
insert into public.ends (id, round_id, end_no) values (:'the_end', :'rnd', 1);

select lives_ok(
  format($$ update public.ends set submitted_at = now() where id = %L $$, :'the_end'),
  'a coach submits an end of their own session'
);
select isnt(
  (select submitted_at from public.ends where id = :'the_end'), null,
  'the end is marked submitted'
);
select lives_ok(
  format($$ update public.ends set submitted_at = null, reopen_reason = 'Fix a score' where id = %L $$, :'the_end'),
  'and can reopen it while the session is in progress'
);
select throws_ok(
  format($$ update public.ends set end_no = 2 where id = %L $$, :'the_end'),
  '42501', null, 'but cannot renumber an end'
);

select lives_ok(
  format($$ update public.sessions set entry_mode = 'round_wise' where id = %L $$, :'sess'),
  'a coach picks the entry mode'
);
select throws_ok(
  format($$ update public.sessions set entry_mode = 'session_wise' where id = %L $$, :'sess'),
  '42501', null, 'and cannot switch it afterwards'
);
select throws_ok(
  format(
    $$ insert into public.sessions (athlete_id, scorer_id, session_type, venue, entry_mode)
       select a.id, %L, 'training', 'outdoor', 'coach_chooses'
       from public.athletes a where a.is_active limit 1 $$,
    :'coach_a'
  ),
  '23514', null, 'coach_chooses is a plan setting, not an entry mode'
);

select pg_temp.act_as(:'coach_b', 'scorer');
update public.ends set submitted_at = now() where id = :'the_end';
select pg_temp.act_as(:'coach_a', 'scorer');
select is(
  (select submitted_at from public.ends where id = :'the_end'), null,
  'another coach cannot submit the end'
);

update public.sessions set status = 'completed', completed_at = now() where id = :'sess';
update public.ends set submitted_at = now() where id = :'the_end';
select is(
  (select submitted_at from public.ends where id = :'the_end'), null,
  'nobody submits an end once the session is submitted'
);

select * from finish();
rollback;
