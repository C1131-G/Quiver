-- admin_set_session_status ran as the caller, who has no access to
-- session_status_changes, so every status change failed. As with
-- arrow_corrections, the log is written only by trusted code: the function
-- runs as its owner (it checks for an admin first) and no client gets a
-- write grant. Admins read the log through the existing policy.
alter function public.admin_set_session_status(uuid, public.session_status, text)
  security definer;

grant select on public.session_status_changes to authenticated;
