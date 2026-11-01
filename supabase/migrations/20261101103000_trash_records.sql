-- Admin managed trash. Trashing a session keeps its complete score tree and
-- hides it from ordinary session lists and analytics; restoring only clears
-- the marker. Athlete history remains attached to the athlete while trashed.

alter table public.athletes
  add column trashed_at timestamptz;

alter table public.sessions
  add column trashed_at timestamptz;

create index athletes_trashed_at_idx on public.athletes (trashed_at)
  where trashed_at is not null;
create index sessions_trashed_at_idx on public.sessions (trashed_at)
  where trashed_at is not null;

-- A trashed athlete cannot be chosen for a new session. Existing sessions
-- remain attached and readable under the normal scorer ownership policy.
drop policy "Admins read all athletes; scorers read active" on public.athletes;
create policy "Admins read all athletes; scorers read active" on public.athletes
  for select to authenticated
  using (
    ((select private.is_admin()) and trashed_at is null)
    or (trashed_at is null and is_active and (select private.is_active_scorer()))
  );

-- Keep trash review inside the admin client through the explicit RPCs below.
create policy "Admins read trashed athletes" on public.athletes
  for select to authenticated
  using ((select private.is_admin()) and trashed_at is not null);
create policy "Admins permanently delete trashed athletes" on public.athletes
  for delete to authenticated
  using ((select private.is_admin()) and trashed_at is not null);

drop policy "Admins read all sessions; scorers read own" on public.sessions;
create policy "Admins read all sessions; scorers read own" on public.sessions
  for select to authenticated
  using (
    (trashed_at is null and (select private.is_admin()))
    or (trashed_at is null and scorer_id = (select auth.uid()) and (select private.is_active_scorer()))
  );
create policy "Admins read trashed sessions" on public.sessions
  for select to authenticated
  using ((select private.is_admin()) and trashed_at is not null);
drop policy "Admins delete sessions" on public.sessions;
create policy "Admins permanently delete trashed sessions" on public.sessions
  for delete to authenticated
  using ((select private.is_admin()) and trashed_at is not null);

-- Trashing a session is an admin-only metadata update. The existing update
-- policy is permissive, so this trigger prevents any scorer from changing it.
create function private.guard_trash_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated'
     and new.trashed_at is distinct from old.trashed_at
     and not (select private.is_admin()) then
    raise exception 'Only an admin can change trash status'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

revoke execute on function private.guard_trash_changes() from public, anon, authenticated;
create trigger athletes_guard_trash
  before update of trashed_at on public.athletes
  for each row execute function private.guard_trash_changes();
create trigger sessions_guard_trash
  before update of trashed_at on public.sessions
  for each row execute function private.guard_trash_changes();

-- Prevent destructive athlete deletion while any session still references it.
create function private.prevent_athlete_delete_with_sessions()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.sessions s where s.athlete_id = old.id) then
    raise exception 'Athletes with session history cannot be permanently deleted'
      using errcode = 'restrict_violation';
  end if;
  return old;
end;
$$;

revoke execute on function private.prevent_athlete_delete_with_sessions() from public, anon, authenticated;
create trigger athletes_prevent_delete_with_sessions
  before delete on public.athletes
  for each row execute function private.prevent_athlete_delete_with_sessions();

-- All analytics share this function; excluding trashed sessions here keeps
-- every aggregate consistent. Cancelled session exclusion remains in place.
create or replace function private.filtered_arrows(
  p_from date,
  p_to date,
  p_athlete_ids uuid[],
  p_category_ids smallint[],
  p_event_ids smallint[],
  p_distance_ids smallint[],
  p_target_face_ids smallint[],
  p_session_types public.session_type[],
  p_venues public.venue[],
  p_genders public.gender[]
)
returns table (
  session_id uuid,
  athlete_id uuid,
  session_date date,
  distance_id smallint,
  target_face_id smallint,
  value text,
  points smallint,
  is_x boolean,
  is_ten_plus_x boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    s.id, s.athlete_id, s.session_date, r.distance_id, r.target_face_id,
    ar.value, ar.points, ar.is_x, ar.is_ten_plus_x
  from public.sessions s
  join public.athletes a on a.id = s.athlete_id
  join public.rounds r on r.session_id = s.id
  join public.ends e on e.round_id = r.id
  join public.arrows ar on ar.end_id = e.id
  where s.status <> 'cancelled'
    and s.trashed_at is null
    and (p_from is null or s.session_date >= p_from)
    and (p_to is null or s.session_date <= p_to)
    and (p_athlete_ids is null or s.athlete_id = any (p_athlete_ids))
    and (p_category_ids is null or s.category_id = any (p_category_ids))
    and (p_event_ids is null or s.event_id = any (p_event_ids))
    and (p_distance_ids is null or r.distance_id = any (p_distance_ids))
    and (p_target_face_ids is null or r.target_face_id = any (p_target_face_ids))
    and (p_session_types is null or s.session_type = any (p_session_types))
    and (p_venues is null or s.venue = any (p_venues))
    and (p_genders is null or a.gender = any (p_genders));
$$;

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
  corrections.correction_count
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

create or replace view public.arrow_details
with (security_invoker = true)
as
select ar.id, s.id as session_id, s.session_date, s.athlete_id, a.id_no,
  a.aai_no, a.full_name as athlete_name, a.gender, s.category_id,
  c.name as category_name, s.event_id, ev.name as event_name,
  s.session_type, s.venue, s.title, s.status, s.scorer_id,
  p.full_name as scorer_name, r.round_no, r.distance_id, d.meters,
  r.target_face_id, tf.name as target_face_name, e.end_no, ar.arrow_no,
  ar.value, ar.points, ar.is_x, ar.is_ten_plus_x
from public.arrows ar
join public.ends e on e.id = ar.end_id
join public.rounds r on r.id = e.round_id
join public.sessions s on s.id = r.session_id
join public.athletes a on a.id = s.athlete_id
join public.categories c on c.id = s.category_id
join public.events ev on ev.id = s.event_id
join public.distances d on d.id = r.distance_id
join public.target_faces tf on tf.id = r.target_face_id
left join public.profiles p on p.id = s.scorer_id
where s.status <> 'cancelled' and s.trashed_at is null;

revoke all on public.session_summaries from anon, public;
grant select on public.session_summaries to authenticated;
revoke all on public.arrow_details from anon, public;
grant select on public.arrow_details to authenticated;

-- QuiverScore needs to hide trashed sessions already stored on a scorer's
-- phone, while normal session RLS continues to hide their rows and scores.
create function public.scorer_trashed_sessions()
returns table (id uuid, trashed_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.trashed_at
  from public.sessions s
  where s.scorer_id = (select auth.uid())
    and s.trashed_at is not null
    and (select private.is_active_scorer());
$$;

revoke all on function public.scorer_trashed_sessions() from public, anon;
grant execute on function public.scorer_trashed_sessions() to authenticated;
