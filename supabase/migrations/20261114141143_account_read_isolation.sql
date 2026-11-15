-- Keep personal records visible only to their owner or an MFA-verified admin.
revoke all on public.account_roles from anon;
drop policy if exists account_roles_select_anon on public.account_roles;
drop policy if exists account_roles_select on public.account_roles;
create policy account_roles_select on public.account_roles
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.kader_form_submissions from anon;
drop policy if exists submissions_select on public.kader_form_submissions;
create policy submissions_select on public.kader_form_submissions
  for select to authenticated
  using (kader_user_id = (select auth.uid()) or exists (
    select 1 from public.account_roles own_role
    where own_role.user_id = (select auth.uid()) and own_role.role_code = 'admin'
      and own_role.revoked_at is null and (select auth.jwt()->>'aal') = 'aal2'
  ));

drop policy if exists claims_select_user on public.claims;
create policy claims_select_user on public.claims
  for select to authenticated
  using (citizen_user_id = (select auth.uid()) or exists (
    select 1 from public.account_roles own_role
    where own_role.user_id = (select auth.uid()) and own_role.role_code = 'admin'
      and own_role.revoked_at is null and (select auth.jwt()->>'aal') = 'aal2'
  ));
