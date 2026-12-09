-- A phone that signs out with no signal keeps the sign-out and reports it at
-- the next sign-in. The log keeps the time it really happened, flagged as a
-- late report. A time in the future, or older than 30 days, is not believed
-- and the entry is stamped now, so a phone cannot rewrite the log.

drop function public.record_logout(text);

create function public.record_logout(
  p_device_id text default null,
  p_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_late boolean := p_at is not null
    and p_at <= now()
    and p_at >= now() - interval '30 days';
begin
  if (select auth.uid()) is null then
    raise exception 'Not allowed' using errcode = 'insufficient_privilege';
  end if;
  insert into public.activity_log (at, user_id, login_id, event, device_id, detail)
  values (
    case when v_late then p_at else now() end,
    (select auth.uid()),
    (select p.login_id from public.profiles p where p.id = (select auth.uid())),
    'logout',
    left(p_device_id, 100),
    case when v_late
      then jsonb_build_object('reported_late', true, 'reported_at', now())
      else '{}'::jsonb
    end
  );
end;
$$;

revoke execute on function public.record_logout(text, timestamptz) from public, anon;
grant execute on function public.record_logout(text, timestamptz) to authenticated;
