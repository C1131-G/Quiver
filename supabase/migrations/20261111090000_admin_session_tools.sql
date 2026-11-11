-- Admin session tools: reset a session, change its status or scorer, and
-- trash every session of a scheduled plan. Also exposes template_id on
-- session_summaries so the dashboard can group results by scheduled session.

create table public.session_status_changes (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  old_status public.session_status not null,
  new_status public.session_status not null,
  reason text not null,
  changed_by uuid references public.profiles (id) on delete set null default auth.uid(),
  changed_at timestamptz not null default now()
);
create index session_status_changes_session_idx
  on public.session_status_changes (session_id);

alter table public.session_status_changes enable row level security;
create policy "Admins read session status changes"
  on public.session_status_changes for select to authenticated
  using ((select private.is_admin()));

-- Clears every score of a session and reopens it. Each removed arrow is logged
-- in arrow_corrections under the given reason.
create function public.admin_reset_session(p_session_id uuid, p_reason text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can reset a session' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(length(trim(p_reason)), 0) = 0 then
    raise exception 'A reason is required' using errcode = 'check_violation';
  end if;

  perform set_config('quiver.correction_reason', left(trim(p_reason), 500), true);

  -- Arrows go first, while their ends still exist, so each one is logged.
  delete from public.arrows
  where end_id in (
    select e.id from public.ends e
    join public.rounds r on r.id = e.round_id
    where r.session_id = p_session_id
  );
  delete from public.ends
  where round_id in (select id from public.rounds where session_id = p_session_id);

  update public.sessions
  set status = 'in_progress', completed_at = null
  where id = p_session_id;

  if not found then
    raise exception 'Session not found' using errcode = 'no_data_found';
  end if;
end;
$$;

create function public.admin_set_session_status(
  p_session_id uuid,
  p_status public.session_status,
  p_reason text
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_old public.session_status;
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can change a session status' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(length(trim(p_reason)), 0) = 0 then
    raise exception 'A reason is required' using errcode = 'check_violation';
  end if;

  select status into v_old from public.sessions where id = p_session_id for update;
  if v_old is null then
    raise exception 'Session not found' using errcode = 'no_data_found';
  end if;
  if v_old = p_status then
    return;
  end if;

  update public.sessions
  set status = p_status,
      completed_at = case when p_status = 'completed' then coalesce(completed_at, now()) else null end
  where id = p_session_id;

  insert into public.session_status_changes (session_id, old_status, new_status, reason)
  values (p_session_id, v_old, p_status, left(trim(p_reason), 500));
end;
$$;

-- Moves a session to another active scorer.
create function public.admin_set_session_scorer(p_session_id uuid, p_scorer_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can change a scorer' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.profiles where id = p_scorer_id and is_active) then
    raise exception 'Choose an active scorer' using errcode = 'check_violation';
  end if;

  update public.sessions set scorer_id = p_scorer_id where id = p_session_id;
  if not found then
    raise exception 'Session not found' using errcode = 'no_data_found';
  end if;
end;
$$;

-- Moves every session started from a scheduled plan to Trash.
create function public.admin_trash_template_sessions(p_template_id uuid)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can delete sessions' using errcode = 'insufficient_privilege';
  end if;

  update public.sessions
  set trashed_at = now()
  where template_id = p_template_id and trashed_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.admin_reset_session(uuid, text) from anon, public;
revoke all on function public.admin_set_session_status(uuid, public.session_status, text) from anon, public;
revoke all on function public.admin_set_session_scorer(uuid, uuid) from anon, public;
revoke all on function public.admin_trash_template_sessions(uuid) from anon, public;
grant execute on function public.admin_reset_session(uuid, text) to authenticated;
grant execute on function public.admin_set_session_status(uuid, public.session_status, text) to authenticated;
grant execute on function public.admin_set_session_scorer(uuid, uuid) to authenticated;
grant execute on function public.admin_trash_template_sessions(uuid) to authenticated;

create or replace view public.session_summaries
with (security_invoker = true)
as
select
  s.id, s.athlete_id, a.id_no, a.full_name as athlete_name, a.gender,
  s.scorer_id, p.full_name as scorer_name, s.category_id, c.name as category_name,
  s.event_id, ev.name as event_name, s.session_type, s.venue, s.session_date,
  s.title, s.status, s.started_at, s.completed_at,
  coalesce(fmt.rounds, 0) as rounds,
  coalesce(fmt.distance_ids, '{}') as distance_ids,
  coalesce(fmt.target_face_ids, '{}') as target_face_ids,
  coalesce(fmt.formats, '') as formats,
  totals.arrows, totals.total_points, totals.arrows * 10 as max_points,
  round(totals.total_points::numeric / nullif(totals.arrows, 0), 2) as avg_arrow,
  totals.x_count, totals.ten_plus_x_count, totals.miss_count,
  corrections.correction_count,
  s.template_id
from public.sessions s
join public.athletes a on a.id = s.athlete_id
join public.categories c on c.id = s.category_id
join public.events ev on ev.id = s.event_id
left join public.profiles p on p.id = s.scorer_id
left join lateral (
  select count(*)::int as rounds,
    array_agg(r.distance_id order by r.round_no) as distance_ids,
    array_agg(r.target_face_id order by r.round_no) as target_face_ids,
    string_agg(distinct d.meters || ' m · ' || tf.name, ', ') as formats
  from public.rounds r
  join public.distances d on d.id = r.distance_id
  join public.target_faces tf on tf.id = r.target_face_id
  where r.session_id = s.id
) fmt on true
cross join lateral (
  select count(ar.id)::int as arrows,
    coalesce(sum(ar.points), 0)::int as total_points,
    count(*) filter (where ar.is_x)::int as x_count,
    count(*) filter (where ar.is_ten_plus_x)::int as ten_plus_x_count,
    count(*) filter (where ar.value = 'M')::int as miss_count
  from public.rounds r
  join public.ends e on e.round_id = r.id
  join public.arrows ar on ar.end_id = e.id
  where r.session_id = s.id
) totals
cross join lateral (
  select count(*)::int as correction_count
  from public.arrow_corrections ac
  where ac.session_id = s.id
) corrections
where s.status <> 'cancelled' and s.trashed_at is null;
