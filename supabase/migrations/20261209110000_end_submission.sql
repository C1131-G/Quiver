-- Coach specification §7 and §10: a coach submits an end (round-wise
-- entry) and records which entry mode a session uses, once.

alter table public.ends add column submitted_at timestamptz;

alter table public.sessions
  add column entry_mode text check (entry_mode in ('round_wise', 'session_wise'));

-- The existing "Update ends of editable sessions" policy already limits who
-- may update an end. This guard limits what: only the submitted mark, so an
-- end cannot be renumbered or moved to another round.
create function private.guard_end_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated'
     and (new.round_id, new.end_no) is distinct from (old.round_id, old.end_no)
     and not (select private.is_admin()) then
    raise exception 'Only an admin can move or renumber an end'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

revoke execute on function private.guard_end_update() from public, anon, authenticated;

create trigger ends_guard_update
  before update of round_id, end_no on public.ends
  for each row execute function private.guard_end_update();

-- The entry mode is picked once. An admin can still correct it.
create function private.guard_entry_mode()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated'
     and old.entry_mode is not null
     and new.entry_mode is distinct from old.entry_mode
     and not (select private.is_admin()) then
    raise exception 'The entry mode of a session cannot change'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

revoke execute on function private.guard_entry_mode() from public, anon, authenticated;

create trigger sessions_guard_entry_mode
  before update of entry_mode on public.sessions
  for each row execute function private.guard_entry_mode();
