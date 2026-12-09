-- Coach specification §8.6: a coach sees the ranking of every athlete in the
-- sessions assigned to them, not only the ones they score themselves.
begin;
create extension if not exists pgtap with schema extensions;

select plan(4);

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
create function pg_temp.act_as_owner()
returns void
language sql
as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;

select pg_temp.act_as_owner();
insert into public.session_templates (id, title, session_date, session_type, venue, published_at)
values ('77777777-7777-4777-8777-777777777701', 'Standings test', current_date, 'training', 'outdoor', now());
insert into public.session_template_coaches (template_id, coach_id)
values ('77777777-7777-4777-8777-777777777701', :'coach_a'),
       ('77777777-7777-4777-8777-777777777701', :'coach_b');
insert into public.sessions (id, athlete_id, scorer_id, session_type, venue, template_id)
select ('77777777-7777-4777-8777-77777777770' || n)::uuid, a.id,
       case n when 2 then :'coach_a'::uuid else :'coach_b'::uuid end,
       'training', 'outdoor', '77777777-7777-4777-8777-777777777701'
from (select id, row_number() over () n from public.athletes limit 2) a;

select pg_temp.act_as(:'coach_a', 'scorer');
select is(
  (select count(*)::int from public.template_standings()), 2,
  'a coach sees both athletes of the plan, including the other coach''s'
);
select is(
  (select count(*)::int from public.sessions where scorer_id = :'coach_b'), 0,
  'while still being unable to read the other coach''s sessions'
);

select pg_temp.act_as_owner();
insert into public.session_template_coaches (template_id, coach_id)
select '77777777-7777-4777-8777-777777777701', id from public.profiles
where role = 'scorer' and id not in (:'coach_a', :'coach_b') limit 1;
delete from public.session_template_coaches where coach_id = :'coach_a';
select pg_temp.act_as(:'coach_a', 'scorer');
select is(
  (select count(*)::int from public.template_standings()), 0,
  'a coach not assigned to the plan sees nothing'
);
select pg_temp.act_as(:'admin_id', 'admin');
select cmp_ok(
  (select count(*)::int from public.template_standings()), '>=', 2,
  'an admin sees every plan'
);

select * from finish();
rollback;
