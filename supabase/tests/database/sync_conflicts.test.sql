-- Coach specification §11: every arrow records who entered it, on which
-- device, how and when; two devices changing the same arrow keep the latest
-- change and alert the admin. Runs against the seeded local database; rolls
-- back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(11);

\set admin_id '00000000-0000-4000-8000-000000000001'
\set coach_a '00000000-0000-4000-8000-000000000002'
\set coach_b '00000000-0000-4000-8000-000000000003'
\set sess '55555555-5555-4555-8555-5555555555c1'
\set rnd '55555555-5555-4555-8555-5555555555c2'
\set end1 '55555555-5555-4555-8555-5555555555c3'
\set arrow1 '55555555-5555-4555-8555-5555555555c5'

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
insert into public.ends (id, round_id, end_no) values (:'end1', :'rnd', 1);

-- Who, where, how and when.
insert into public.arrows (id, end_id, arrow_no, value, device_id, entry_mode, entered_at)
values (:'arrow1', :'end1', 1, '9', 'phone-1', 'round_wise', '2026-12-09 08:00:00+00');
select is(
  (select entered_by from public.arrows where id = :'arrow1'), :'coach_a'::uuid,
  'the server records which coach entered the arrow'
);
select is(
  (select device_id || '/' || entry_mode from public.arrows where id = :'arrow1'),
  'phone-1/round_wise', 'with the device and the entry mode'
);
select is(
  (select entered_at from public.arrows where id = :'arrow1'),
  '2026-12-09 08:00:00+00'::timestamptz, 'and the time on the phone'
);

-- The same device changing its own arrow is not a conflict.
update public.arrows set value = '10', entered_at = '2026-12-09 08:01:00+00'
where id = :'arrow1';
select pg_temp.act_as(:'admin_id', 'admin');
select is(
  (select count(*)::int from public.sync_conflicts), 0,
  'one device editing its own arrow raises no alert'
);

-- A later change from another device wins and raises an alert.
select pg_temp.act_as(:'coach_a', 'scorer');
update public.arrows set value = '8', device_id = 'phone-2', entered_at = '2026-12-09 08:05:00+00'
where id = :'arrow1';
select is(
  (select value from public.arrows where id = :'arrow1'), '8',
  'the later change from another device is kept'
);

-- An earlier change arriving late loses and also raises an alert.
update public.arrows set value = '5', device_id = 'phone-1', entered_at = '2026-12-09 08:02:00+00'
where id = :'arrow1';
select is(
  (select value from public.arrows where id = :'arrow1'), '8',
  'a stale change arriving late does not overwrite it'
);

select pg_temp.act_as(:'admin_id', 'admin');
select is(
  (select count(*)::int from public.sync_conflicts where resolved_at is null), 2,
  'both clashes alert the admin'
);
select is(
  (select kept_value || '<-' || dropped_value from public.sync_conflicts
   order by id desc limit 1),
  '8<-5', 'recording which value was kept and which dropped'
);

-- Access.
select public.resolve_sync_conflict((select min(id) from public.sync_conflicts));
select is(
  (select count(*)::int from public.sync_conflicts where resolved_at is null), 1,
  'an admin marks one reviewed'
);
select pg_temp.act_as(:'coach_b', 'scorer');
select is(
  (select count(*)::int from public.sync_conflicts), 0,
  'a coach sees no conflicts'
);
select throws_ok(
  $$ select public.resolve_sync_conflict(1) $$,
  '42501', null, 'and cannot resolve them'
);

select * from finish();
rollback;
