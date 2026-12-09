-- Coach specification §10. Edits to a round after it was submitted are
-- logged with a reason, and once the session is submitted a coach can only
-- ask an admin for a correction.

-- ---------------------------------------------------------------------------
-- A round that was submitted stays on the record, even after it is reopened
-- ---------------------------------------------------------------------------

alter table public.ends
  add column was_submitted boolean not null default false,
  add column reopen_reason text
    check (reopen_reason is null or length(trim(reopen_reason)) between 1 and 500);

create function private.track_end_submission()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.submitted_at is not null then
    new.was_submitted := true;
  end if;
  -- A coach reopening a submitted round says why; every later change to it
  -- is logged with that reason. An admin is not asked.
  if tg_op = 'UPDATE'
     and old.submitted_at is not null
     and new.submitted_at is null
     and current_user = 'authenticated'
     and not (select private.is_admin())
     and nullif(trim(coalesce(new.reopen_reason, '')), '') is null then
    raise exception 'Reopening a submitted round needs a reason'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke execute on function private.track_end_submission() from public, anon, authenticated;

create trigger ends_track_submission
  before insert or update of submitted_at on public.ends
  for each row execute function private.track_end_submission();

-- ---------------------------------------------------------------------------
-- The audit log also records changes to a round that was once submitted
-- ---------------------------------------------------------------------------

create or replace function private.log_arrow_correction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_end_id uuid;
  v_arrow_id uuid;
  v_arrow_no smallint;
  v_old text;
  v_new text;
  v_session_id uuid;
  v_status public.session_status;
  v_round_no smallint;
  v_end_no smallint;
  v_was_submitted boolean;
  v_reopen_reason text;
begin
  if tg_op = 'UPDATE' then
    if new.value is not distinct from old.value then
      return null;
    end if;
    v_end_id := new.end_id; v_arrow_id := new.id; v_arrow_no := new.arrow_no;
    v_old := old.value; v_new := new.value;
  elsif tg_op = 'INSERT' then
    v_end_id := new.end_id; v_arrow_id := new.id; v_arrow_no := new.arrow_no;
    v_new := new.value;
  else
    -- The arrow is gone, so the entry cannot reference it.
    v_end_id := old.end_id; v_arrow_no := old.arrow_no;
    v_old := old.value;
  end if;

  select r.session_id, s.status, r.round_no, e.end_no, e.was_submitted, e.reopen_reason
    into v_session_id, v_status, v_round_no, v_end_no, v_was_submitted, v_reopen_reason
  from public.ends e
  join public.rounds r on r.id = e.round_id
  join public.sessions s on s.id = r.session_id
  where e.id = v_end_id;

  -- A whole end or session being deleted is not an arrow correction.
  if v_session_id is null then
    return null;
  end if;

  -- Logged: anything an admin does; a value changed after the session was
  -- submitted; and any change to a round that was submitted and reopened.
  if not (select private.is_admin())
     and not (tg_op = 'UPDATE' and v_status = 'completed')
     and not (v_was_submitted and v_status = 'in_progress') then
    return null;
  end if;

  insert into public.arrow_corrections (
    arrow_id, session_id, round_no, end_no, arrow_no,
    old_value, new_value, reason, corrected_by
  )
  values (
    v_arrow_id, v_session_id, v_round_no, v_end_no, v_arrow_no,
    v_old, v_new,
    coalesce(nullif(current_setting('quiver.correction_reason', true), ''), v_reopen_reason),
    (select auth.uid())
  );
  return null;
end;
$$;

revoke execute on function private.log_arrow_correction() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Correction requests
-- ---------------------------------------------------------------------------

create table public.correction_requests (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  arrow_id uuid not null references public.arrows (id) on delete cascade,
  proposed_value text not null
    check (proposed_value in ('X', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', 'M')),
  reason text not null check (length(trim(reason)) between 1 and 500),
  requested_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  decision_note text check (decision_note is null or length(decision_note) <= 500),
  created_at timestamptz not null default now()
);

create index correction_requests_session_id_idx on public.correction_requests (session_id);
create index correction_requests_arrow_id_idx on public.correction_requests (arrow_id);
create index correction_requests_requested_by_idx on public.correction_requests (requested_by);
create unique index correction_requests_one_open_per_arrow
  on public.correction_requests (arrow_id) where status = 'pending';

alter table public.correction_requests enable row level security;

create policy "Admins and the requesting coach read requests" on public.correction_requests
  for select to authenticated
  using ((select private.is_admin()) or requested_by = (select auth.uid()));

-- Only for the coach's own submitted session, and only for an arrow in it.
create policy "Coaches request corrections to their submitted sessions" on public.correction_requests
  for insert to authenticated
  with check (
    requested_by = (select auth.uid())
    and status = 'pending'
    and (select private.is_active_scorer())
    and exists (
      select 1
      from public.sessions s
      join public.rounds r on r.session_id = s.id
      join public.ends e on e.round_id = r.id
      join public.arrows ar on ar.end_id = e.id
      where s.id = session_id
        and ar.id = arrow_id
        and s.scorer_id = (select auth.uid())
        and s.status = 'completed'
    )
  );

revoke all on public.correction_requests from anon;
grant select, insert on public.correction_requests to authenticated;

-- An admin approves or rejects. Approving changes the arrow through the
-- audited path, with the coach's reason in the log.
create function public.decide_correction_request(
  p_id uuid,
  p_approve boolean,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.correction_requests;
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can decide a correction request'
      using errcode = 'insufficient_privilege';
  end if;

  select * into v_request from public.correction_requests where id = p_id for update;
  if not found then
    raise exception 'Correction request not found' using errcode = 'P0002';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'This request was already decided' using errcode = 'check_violation';
  end if;

  if p_approve then
    perform set_config('quiver.correction_reason', v_request.reason, true);
    update public.arrows set value = v_request.proposed_value where id = v_request.arrow_id;
    perform set_config('quiver.correction_reason', '', true);
  end if;

  update public.correction_requests
  set status = case when p_approve then 'approved' else 'rejected' end,
      decided_by = (select auth.uid()),
      decided_at = now(),
      decision_note = left(trim(p_note), 500)
  where id = p_id;
end;
$$;

revoke execute on function public.decide_correction_request(uuid, boolean, text) from public, anon;
grant execute on function public.decide_correction_request(uuid, boolean, text) to authenticated;
