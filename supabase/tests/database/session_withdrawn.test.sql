-- Coach specification §12: a coach withdraws an athlete with a reason; the
-- session then counts in no statistic. Runs against the seeded local
-- database; rolls back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

\set admin_id '00000000-0000-4000-8000-000000000001'
\set coach_a '00000000-0000-4000-8000-000000000002'
\set coach_b '00000000-0000-4000-8000-000000000003'
\set sess '44444444-4444-4444-8444-4444444444b1'
\set rnd '44444444-4444-4444-8444-4444444444b2'
\set the_end '44444444-4444-4444-8444-4444444444b3'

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
insert into public.arrows (end_id, arrow_no, value) values (:'the_end', 1, '10');

select throws_ok(
  format($$ update public.sessions set status = 'withdrawn' where id = %L $$, :'sess'),
  '23514', null, 'withdrawing needs a reason'
);
select throws_ok(
  format($$ update public.sessions set withdrawn_reason = 'Injury' where id = %L $$, :'sess'),
  '23514', null, 'a reason without a withdrawal is refused'
);

select is(
  (select count(*)::int from public.session_summaries where id = :'sess'), 1,
  'an in-progress session is in the summaries'
);

select lives_ok(
  format($$ update public.sessions set status = 'withdrawn', withdrawn_reason = 'Injured wrist'
            where id = %L $$, :'sess'),
  'a coach withdraws their own athlete with a reason'
);
select is(
  (select count(*)::int from public.session_summaries where id = :'sess'), 0,
  'a withdrawn session leaves the summaries'
);
select is(
  (select count(*)::int from public.arrow_details where session_id = :'sess'), 0,
  'and the arrow export'
);
select is(
  (select count(*)::int from private.filtered_arrows(null, null, null, null, null, null, null, null, null, null)
   where session_id = :'sess'), 0,
  'and every analytic'
);

select pg_temp.act_as(:'coach_b', 'scorer');
update public.sessions set withdrawn_reason = 'Tampered' where id = :'sess';
select pg_temp.act_as(:'admin_id', 'admin');
select is(
  (select withdrawn_reason from public.sessions where id = :'sess'), 'Injured wrist',
  'another coach cannot change the reason'
);

select * from finish();
rollback;
