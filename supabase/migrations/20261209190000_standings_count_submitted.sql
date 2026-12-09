-- Coach specification §7.3: the live ranking counts a round-wise session's
-- submitted rounds and a session-wise session only once it is completed.
-- A session with no entry mode (scored before plans had one) counts every
-- arrow shot. Same rule the phone and the dashboard scoreboard apply.

create or replace function public.template_standings()
returns table (
  session_id uuid,
  template_id uuid,
  athlete_name text,
  arrows integer,
  total_points integer,
  ten_plus_x_count integer,
  x_count integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.id, s.template_id, s.athlete_name, counted.arrows,
         counted.total_points, counted.ten_plus_x_count, counted.x_count
  from public.session_summaries s
  join public.sessions se on se.id = s.id
  cross join lateral (
    select count(a.id)::int as arrows,
           coalesce(sum(a.points), 0)::int as total_points,
           (count(*) filter (where a.is_ten_plus_x))::int as ten_plus_x_count,
           (count(*) filter (where a.is_x))::int as x_count
    from public.rounds r
    join public.ends e on e.round_id = r.id
    join public.arrows a on a.end_id = e.id
    where r.session_id = s.id
      and case se.entry_mode
            when 'round_wise' then e.submitted_at is not null
            when 'session_wise' then se.status = 'completed'
            else true
          end
  ) counted
  where s.template_id is not null
    and (
      (select private.is_admin())
      or exists (
        select 1 from public.session_template_coaches c
        where c.template_id = s.template_id and c.coach_id = (select auth.uid())
      )
    );
$$;
