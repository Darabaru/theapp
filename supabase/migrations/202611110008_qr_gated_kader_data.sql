-- An assigned kader sees scheduling details only. The citizen's PII is revealed
-- through preview_case_qr after scanning that citizen's one-use QR.
create or replace function public.list_kader_tasks()
returns table(id uuid, registration_id uuid, kader_user_id uuid, kind text,
  due_on date, status text, full_name text, person_type text, guardian_name text,
  contact_phone text, visit_address text, area_code text, outcome text, followup text, note text)
language sql stable security definer set search_path = ''
as $$
  with me as (
    select exists(select 1 from public.account_roles ar
      where ar.user_id=auth.uid() and ar.role_code='admin' and ar.revoked_at is null) as is_admin,
    exists(select 1 from public.account_roles ar
      where ar.user_id=auth.uid() and ar.role_code='kader' and ar.revoked_at is null) as is_kader
  )
  select t.id,t.registration_id,t.kader_user_id,t.kind,t.due_on,t.status,
    case when me.is_admin then r.full_name else null end,
    case when me.is_admin then r.person_type else null end,
    case when me.is_admin then r.guardian_name else null end,
    case when me.is_admin then r.contact_phone else null end,
    case when me.is_admin then r.visit_address else null end,
    r.area_code,
    case when me.is_admin then f.outcome else null end,
    case when me.is_admin then f.followup else null end,
    case when me.is_admin then f.note else null end
  from public.kader_tasks t join public.registration_cases r on r.id=t.registration_id
  left join public.field_reports f on f.task_id=t.id cross join me
  where auth.uid() is not null and auth.jwt()->>'aal'='aal2'
    and (me.is_admin or (me.is_kader and t.kader_user_id=auth.uid()))
  order by t.due_on,t.assigned_at;
$$;

drop function public.complete_kader_task(uuid,text,text,text);
