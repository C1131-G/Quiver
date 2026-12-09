-- Coach specification §11: every arrow says who entered it, on which device,
-- in which entry mode and when. When two phones change the same arrow the
-- latest change wins and the admin is told, so nothing is lost silently.

alter table public.arrows
  add column entered_by uuid references public.profiles (id) on delete set null,
  add column device_id text check (device_id is null or length(device_id) <= 100),
  add column entry_mode text check (entry_mode is null or entry_mode in ('round_wise', 'session_wise')),
  add column entered_at timestamptz;

create index arrows_entered_by_idx on public.arrows (entered_by);

create table public.sync_conflicts (
  id bigint generated always as identity primary key,
  arrow_id uuid references public.arrows (id) on delete cascade,
  session_id uuid references public.sessions (id) on delete cascade,
  kept_value text not null,
  dropped_value text not null,
  kept_device text,
  dropped_device text,
  detected_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null
);

create index sync_conflicts_open_idx on public.sync_conflicts (detected_at desc) where resolved_at is null;
create index sync_conflicts_arrow_idx on public.sync_conflicts (arrow_id);
create index sync_conflicts_session_idx on public.sync_conflicts (session_id);
create index sync_conflicts_resolved_by_idx on public.sync_conflicts (resolved_by);

alter table public.sync_conflicts enable row level security;

create policy "Admins read sync conflicts" on public.sync_conflicts
  for select to authenticated using ((select private.is_admin()));

revoke all on public.sync_conflicts from anon, authenticated;
grant select on public.sync_conflicts to authenticated;

create function public.resolve_sync_conflict(p_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can review a conflict' using errcode = 'insufficient_privilege';
  end if;
  update public.sync_conflicts
  set resolved_at = now(), resolved_by = (select auth.uid())
  where id = p_id and resolved_at is null;
end;
$$;

revoke execute on function public.resolve_sync_conflict(bigint) from public, anon;
grant execute on function public.resolve_sync_conflict(bigint) to authenticated;

-- Stamps who entered the arrow, and settles a clash between two devices.
create function private.stamp_arrow_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session_id uuid;
begin
  if tg_op = 'INSERT' then
    new.entered_by := (select auth.uid());
    return new;
  end if;

  if new.value is not distinct from old.value then
    return new;
  end if;

  -- An admin's change is the newest word, whatever a phone says.
  if (select private.is_admin()) then
    new.entered_by := (select auth.uid());
    new.device_id := 'admin';
    new.entered_at := now();
    return new;
  end if;

  new.entered_by := (select auth.uid());

  -- Two devices disagree: the later change wins, the other is recorded.
  if old.device_id is not null and new.device_id is not null
     and old.device_id is distinct from new.device_id then
    select r.session_id into v_session_id
    from public.ends e join public.rounds r on r.id = e.round_id
    where e.id = new.end_id;

    if old.entered_at is not null and new.entered_at is not null
       and new.entered_at < old.entered_at then
      insert into public.sync_conflicts (arrow_id, session_id, kept_value, dropped_value, kept_device, dropped_device)
      values (new.id, v_session_id, old.value, new.value, old.device_id, new.device_id);
      new.value := old.value;
      new.device_id := old.device_id;
      new.entered_at := old.entered_at;
      new.entry_mode := old.entry_mode;
      new.entered_by := old.entered_by;
    else
      insert into public.sync_conflicts (arrow_id, session_id, kept_value, dropped_value, kept_device, dropped_device)
      values (new.id, v_session_id, new.value, old.value, new.device_id, old.device_id);
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function private.stamp_arrow_entry() from public, anon, authenticated;

create trigger arrows_stamp_entry
  before insert or update on public.arrows
  for each row execute function private.stamp_arrow_entry();
