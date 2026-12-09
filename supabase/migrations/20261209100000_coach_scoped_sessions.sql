-- Coach specification §12: a coach reads only the published sessions that
-- are assigned to them, and starts sessions only from those. Admins still
-- read every plan. The rounds and athletes of a plan follow it through the
-- existing "visible template" policies.

drop policy "Admins and active scorers read templates" on public.session_templates;
create policy "Admins and assigned coaches read templates" on public.session_templates
  for select to authenticated
  using (
    (select private.is_admin())
    or (
      (select private.is_active_scorer())
      and published_at is not null
      and exists (
        select 1 from public.session_template_coaches c
        where c.template_id = session_templates.id
          and c.coach_id = (select auth.uid())
      )
    )
  );

drop policy "Active scorers start their own sessions" on public.sessions;
create policy "Active scorers start their own sessions" on public.sessions
  for insert to authenticated
  with check (
    scorer_id = (select auth.uid())
    and (select private.is_active_scorer())
    -- Visible means published and assigned (see the templates policy).
    and (
      template_id is null
      or exists (select 1 from public.session_templates t where t.id = template_id)
    )
  );
