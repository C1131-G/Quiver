-- Coach specification §6: a scheduled session also carries its start time,
-- bow type, number of sessions, submission mode, arrow order, per-athlete
-- target position and the coaches assigned to it, and stays a draft until an
-- admin publishes it.

create type public.submission_mode as enum ('round_wise', 'session_wise', 'coach_chooses');
create type public.arrow_order as enum ('sorted', 'as_entered');

alter table public.session_templates
  add column start_time time,
  -- FN / AN is the part of the day, so it follows the start time.
  add column time_of_day text generated always as (
    case when start_time is null then null
         when start_time < time '12:00' then 'FN'
         else 'AN' end
  ) stored,
  add column event_id smallint references public.events (id),
  add column session_count smallint not null default 1 check (session_count >= 1),
  add column submission_mode public.submission_mode not null default 'coach_chooses',
  add column arrow_order public.arrow_order not null default 'sorted',
  add column published_at timestamptz;

-- Plans made before publishing existed were already visible to scorers.
update public.session_templates set published_at = created_at;

create index session_templates_event_id_idx on public.session_templates (event_id);

alter table public.session_template_athletes
  add column target_position text check (target_position ~ '^[0-9]{1,3}[A-D]$');

create table public.session_template_coaches (
  template_id uuid not null references public.session_templates (id) on delete cascade,
  coach_id uuid not null references public.profiles (id) on delete cascade,
  primary key (template_id, coach_id)
);

create index session_template_coaches_coach_id_idx
  on public.session_template_coaches (coach_id);

alter table public.session_template_coaches enable row level security;

create policy "Admins and the coach read assignments" on public.session_template_coaches
  for select to authenticated
  using ((select private.is_admin()) or coach_id = (select auth.uid()));
create policy "Admins assign coaches" on public.session_template_coaches
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins unassign coaches" on public.session_template_coaches
  for delete to authenticated using ((select private.is_admin()));

revoke all on public.session_template_coaches from anon;
grant select, insert, delete on public.session_template_coaches to authenticated;

-- One call saves the whole plan. `p_setup` keys: start_time, event_id,
-- session_count, submission_mode, arrow_order, publish. Anything left out
-- falls back to its default, so the call always describes the full state.
drop function public.save_session_template(
  uuid, text, date, public.session_type, public.venue, jsonb, uuid[]
);

create function public.save_session_template(
  p_id uuid,
  p_title text,
  p_session_date date,
  p_session_type public.session_type,
  p_venue public.venue,
  p_rounds jsonb,
  p_athlete_ids uuid[],
  p_setup jsonb default '{}'::jsonb,
  p_coach_ids uuid[] default '{}'::uuid[],
  p_positions jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := coalesce(p_id, gen_random_uuid());
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can plan sessions' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_rounds) is distinct from 'array'
     or jsonb_array_length(p_rounds) not between 1 and 6 then
    raise exception 'A scheduled session needs 1 to 6 rounds' using errcode = 'check_violation';
  end if;
  if coalesce(cardinality(p_athlete_ids), 0) = 0 then
    raise exception 'Choose at least one athlete' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_coach_ids, '{}')) as c(id)
    where not exists (
      select 1 from public.profiles p
      where p.id = c.id and p.role = 'scorer' and p.is_active
    )
  ) then
    raise exception 'Only an active coach can be assigned' using errcode = 'check_violation';
  end if;

  insert into public.session_templates (
    id, title, session_date, session_type, venue,
    start_time, event_id, session_count, submission_mode, arrow_order, published_at
  )
  values (
    v_id, trim(p_title), p_session_date, p_session_type, p_venue,
    nullif(p_setup ->> 'start_time', '')::time,
    nullif(p_setup ->> 'event_id', '')::smallint,
    coalesce((p_setup ->> 'session_count')::smallint, 1),
    coalesce((p_setup ->> 'submission_mode')::public.submission_mode, 'coach_chooses'),
    coalesce((p_setup ->> 'arrow_order')::public.arrow_order, 'sorted'),
    case when coalesce((p_setup ->> 'publish')::boolean, false) then now() end
  )
  on conflict (id) do update
    set title = excluded.title,
        session_date = excluded.session_date,
        session_type = excluded.session_type,
        venue = excluded.venue,
        start_time = excluded.start_time,
        event_id = excluded.event_id,
        session_count = excluded.session_count,
        submission_mode = excluded.submission_mode,
        arrow_order = excluded.arrow_order,
        -- Publishing again keeps the first publish time.
        published_at = case
          when excluded.published_at is null then null
          else coalesce(public.session_templates.published_at, excluded.published_at)
        end;

  delete from public.session_template_rounds where template_id = v_id;
  insert into public.session_template_rounds (
    template_id, round_no, distance_id, target_face_id, arrows_per_end, planned_ends
  )
  select v_id, r.round_no::smallint, r.distance_id, r.target_face_id, r.arrows_per_end, r.planned_ends
  from rows from (
    jsonb_to_recordset(p_rounds)
      as (distance_id smallint, target_face_id smallint, arrows_per_end smallint, planned_ends smallint)
  ) with ordinality
    as r (distance_id, target_face_id, arrows_per_end, planned_ends, round_no);

  delete from public.session_template_athletes where template_id = v_id;
  insert into public.session_template_athletes (template_id, athlete_id, target_position)
  select v_id, athlete_id, p_positions ->> athlete_id::text
  from (select distinct athlete_id from unnest(p_athlete_ids) as athlete_id) picked;

  delete from public.session_template_coaches where template_id = v_id;
  insert into public.session_template_coaches (template_id, coach_id)
  select v_id, coach_id from (select distinct coach_id from unnest(p_coach_ids) as coach_id) assigned;

  return v_id;
end;
$$;

revoke execute on function public.save_session_template(
  uuid, text, date, public.session_type, public.venue, jsonb, uuid[], jsonb, uuid[], jsonb
) from public, anon;
grant execute on function public.save_session_template(
  uuid, text, date, public.session_type, public.venue, jsonb, uuid[], jsonb, uuid[], jsonb
) to authenticated;
