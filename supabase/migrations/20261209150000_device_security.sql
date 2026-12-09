-- Coach specification §4.4: an admin can end every session a coach has.
-- The phone notices on its next token refresh and returns to sign-in; scores
-- not yet sent stay in the phone's own database.

create function public.admin_sign_out_everywhere(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Only an admin can sign an account out' using errcode = 'insufficient_privilege';
  end if;
  -- Refresh tokens cascade from sessions, so the phone cannot renew.
  delete from auth.sessions where user_id = p_user_id;
end;
$$;

revoke execute on function public.admin_sign_out_everywhere(uuid) from public, anon;
grant execute on function public.admin_sign_out_everywhere(uuid) to authenticated;
