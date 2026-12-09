-- Coach specification §8.6 and Q10: a coach ranks every athlete in the
-- sessions assigned to them. RLS keeps each coach's own sessions private, so
-- this returns only the totals, and only for plans the caller is assigned to
-- (an admin sees them all). Cancelled and withdrawn sessions are left out,
-- as in every other statistic.

create function public.template_standings()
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
  select s.id, s.template_id, s.athlete_name, coalesce(s.arrows, 0),
         coalesce(s.total_points, 0), coalesce(s.ten_plus_x_count, 0),
         coalesce(s.x_count, 0)
  from public.session_summaries s
  where s.template_id is not null
    and (
      (select private.is_admin())
      or exists (
        select 1 from public.session_template_coaches c
        where c.template_id = s.template_id and c.coach_id = (select auth.uid())
      )
    );
$$;

revoke execute on function public.template_standings() from public, anon;
grant execute on function public.template_standings() to authenticated;
