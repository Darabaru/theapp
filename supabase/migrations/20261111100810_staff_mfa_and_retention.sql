-- Staff PII access requires a verified TOTP session (aal2).
-- Cases become due for deletion 90 days after verification.
alter table public.registration_cases
  add column closed_at timestamptz,
  add column retention_due_at timestamptz;
create index registration_cases_retention_idx
  on public.registration_cases(retention_due_at) where retention_due_at is not null;

create or replace function public.list_registrations()
returns setof public.registration_cases
language sql stable security definer set search_path = ''
as $$
  select r.* from public.registration_cases r
  where (select auth.uid()) is not null and
    (r.owner_user_id = (select auth.uid()) or exists (
      select 1 from public.account_roles ar where ar.user_id = (select auth.uid())
        and ar.role_code = 'admin' and ar.revoked_at is null
        and auth.jwt()->>'aal' = 'aal2'
    ))
  order by r.created_at desc;
$$;

create or replace function public.list_kader_directory()
returns table(user_id uuid, display_name text)
language sql stable security definer set search_path = ''
as $$
  select u.id, coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), u.email)
  from auth.users u join public.account_roles ar on ar.user_id = u.id
  where (select auth.uid()) is not null and auth.jwt()->>'aal' = 'aal2' and ar.role_code = 'kader'
    and ar.revoked_at is null and exists (
      select 1 from public.account_roles me where me.user_id = (select auth.uid())
        and me.role_code = 'admin' and me.revoked_at is null
    ) order by 2;
$$;

create or replace function public.list_kader_tasks()
returns table(id uuid, registration_id uuid, kader_user_id uuid, kind text,
  due_on date, status text, full_name text, person_type text, guardian_name text,
  contact_phone text, visit_address text, area_code text, outcome text, followup text, note text)
language sql stable security definer set search_path = ''
as $$
  select t.id, t.registration_id, t.kader_user_id, t.kind, t.due_on, t.status,
    r.full_name, r.person_type, r.guardian_name, r.contact_phone, r.visit_address, r.area_code,
    f.outcome, f.followup, f.note
  from public.kader_tasks t
  join public.registration_cases r on r.id = t.registration_id
  left join public.field_reports f on f.task_id = t.id
  where (select auth.uid()) is not null and auth.jwt()->>'aal' = 'aal2' and (
    (t.kader_user_id = (select auth.uid()) and exists (
      select 1 from public.account_roles ar where ar.user_id = (select auth.uid())
        and ar.role_code = 'kader' and ar.revoked_at is null
    )) or exists (
      select 1 from public.account_roles ar where ar.user_id = (select auth.uid())
        and ar.role_code = 'admin' and ar.revoked_at is null
    )
  ) order by t.due_on, t.assigned_at;
$$;

create or replace function public.grant_kader_by_email(p_email text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_target uuid;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'admin' and ar.revoked_at is null)
  then raise exception 'Admin role required' using errcode = '42501'; end if;
  select u.id into v_target from auth.users u
  where lower(u.email) = lower(btrim(p_email)) and u.email_confirmed_at is not null;
  if v_target is null then raise exception 'Confirmed account unavailable' using errcode = '22023'; end if;
  insert into public.account_roles(user_id, role_code, granted_by)
  values (v_target, 'kader', v_actor)
  on conflict (user_id, role_code) do update
    set revoked_at = null, granted_at = now(), granted_by = excluded.granted_by;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'role.kader.granted', 'account', v_target);
  return v_target;
end;
$$;

create or replace function public.revoke_kader_by_email(p_email text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_target uuid;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'admin' and ar.revoked_at is null)
  then raise exception 'Admin role required' using errcode = '42501'; end if;
  select u.id into v_target from auth.users u where lower(u.email) = lower(btrim(p_email));
  if v_target is null then raise exception 'Account unavailable' using errcode = '22023'; end if;
  update public.account_roles set revoked_at = now()
  where user_id = v_target and role_code = 'kader' and revoked_at is null;
  if not found then raise exception 'Active kader role unavailable' using errcode = '22023'; end if;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'role.kader.revoked', 'account', v_target);
end;
$$;

create or replace function public.assign_kader_task(p_registration_id uuid, p_kader_user_id uuid,
  p_kind text, p_due_on date) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_id uuid; v_status text;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'admin' and ar.revoked_at is null)
  then raise exception 'Admin role required' using errcode = '42501'; end if;
  if p_kind not in ('visit','growth_followup','pregnancy_followup') or p_due_on < current_date
  then raise exception 'Invalid assignment' using errcode = '22023'; end if;
  if not exists (select 1 from public.account_roles ar where ar.user_id = p_kader_user_id
    and ar.role_code = 'kader' and ar.revoked_at is null)
  then raise exception 'Kader account unavailable' using errcode = '22023'; end if;
  select r.status into v_status from public.registration_cases r where r.id = p_registration_id for update;
  if v_status not in ('pending','needs_correction')
  then raise exception 'Registration cannot be assigned' using errcode = '22023'; end if;
  insert into public.kader_tasks(registration_id, kader_user_id, assigned_by, kind, due_on)
  values (p_registration_id, p_kader_user_id, v_actor, p_kind, p_due_on) returning id into v_id;
  update public.registration_cases set status = 'assigned', updated_at = now() where id = p_registration_id;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'task.assigned', 'registration', p_registration_id);
  return v_id;
end;
$$;

create or replace function public.reassign_kader_task(p_task_id uuid, p_kader_user_id uuid,
  p_due_on date) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_registration_id uuid;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'admin' and ar.revoked_at is null)
  then raise exception 'Admin role required' using errcode = '42501'; end if;
  if p_due_on is null or p_due_on < current_date or not exists (
    select 1 from public.account_roles ar where ar.user_id = p_kader_user_id
      and ar.role_code = 'kader' and ar.revoked_at is null
  ) then raise exception 'Invalid reassignment' using errcode = '22023'; end if;
  select t.registration_id into v_registration_id from public.kader_tasks t
    where t.id = p_task_id and t.status = 'assigned' for update;
  if v_registration_id is null then raise exception 'Open task unavailable' using errcode = '22023'; end if;
  update public.kader_tasks set kader_user_id = p_kader_user_id, assigned_by = v_actor,
    due_on = p_due_on, assigned_at = now() where id = p_task_id;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'task.reassigned', 'registration', v_registration_id);
end;
$$;

create or replace function public.complete_kader_task(p_task_id uuid, p_outcome text,
  p_followup text, p_note text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_registration_id uuid;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'kader' and ar.revoked_at is null)
  then raise exception 'Kader role required' using errcode = '42501'; end if;
  if p_outcome not in ('met','reschedule','not_met','refer_to_professional')
    or p_followup is null or char_length(btrim(p_followup)) not between 2 and 240
    or char_length(coalesce(p_note,'')) > 500
  then raise exception 'Invalid report' using errcode = '22023'; end if;
  select t.registration_id into v_registration_id from public.kader_tasks t
    where t.id = p_task_id and t.kader_user_id = v_actor and t.status = 'assigned' for update;
  if v_registration_id is null then raise exception 'Task unavailable' using errcode = '42501'; end if;
  insert into public.field_reports(task_id, submitted_by, outcome, followup, note)
  values (p_task_id, v_actor, p_outcome, btrim(p_followup), nullif(btrim(p_note), ''));
  update public.kader_tasks set status = 'completed', completed_at = now() where id = p_task_id;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'task.completed', 'registration', v_registration_id);
end;
$$;

create or replace function public.review_registration(p_registration_id uuid,
  p_status text, p_note text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_current text;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'admin' and ar.revoked_at is null)
  then raise exception 'Admin role required' using errcode = '42501'; end if;
  if p_status not in ('verified','needs_correction') or p_note is null
    or char_length(btrim(p_note)) not between 5 and 500
  then raise exception 'Invalid review' using errcode = '22023'; end if;
  select r.status into v_current from public.registration_cases r where r.id = p_registration_id for update;
  if v_current not in ('pending','assigned','needs_correction')
  then raise exception 'Registration unavailable for review' using errcode = '22023'; end if;
  if p_status = 'verified' and not exists (
    select 1 from public.kader_tasks t where t.registration_id = p_registration_id and t.status = 'completed'
  ) then raise exception 'Completed visit required' using errcode = '22023'; end if;
  update public.registration_cases set status = p_status, decision_note = btrim(p_note),
    reviewed_by = v_actor, reviewed_at = now(), updated_at = now(),
    closed_at = case when p_status = 'verified' then now() else null end,
    retention_due_at = case when p_status = 'verified' then now() + interval '90 days' else null end
  where id = p_registration_id;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'registration.' || p_status, 'registration', p_registration_id);
end;
$$;

create function public.delete_due_registrations()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_count integer; v_ids uuid[];
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2' or v_actor is null or not exists (
    select 1 from public.account_roles ar where ar.user_id = v_actor
      and ar.role_code = 'admin' and ar.revoked_at is null
  ) then raise exception 'Verified admin required' using errcode = '42501'; end if;
  select array_agg(r.id) into v_ids from public.registration_cases r
  where r.retention_due_at <= now() and r.status = 'verified';
  if v_ids is null then return 0; end if;
  select array_length(v_ids, 1) into v_count;
  delete from public.audit_events where object_type = 'registration' and object_id = any(v_ids);
  delete from public.field_reports where task_id in (
    select id from public.kader_tasks where registration_id = any(v_ids));
  delete from public.kader_tasks where registration_id = any(v_ids);
  delete from public.registration_cases where id = any(v_ids);
  return v_count;
end;
$$;
revoke all on function public.delete_due_registrations() from public, anon, authenticated;
grant execute on function public.delete_due_registrations() to authenticated;
