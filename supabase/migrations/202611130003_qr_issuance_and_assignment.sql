-- Metadata ledger stays available after short-lived credentials are rotated or purged.
create table public.qr_issues (
  id bigint generated always as identity primary key,
  purpose text not null check (purpose='identity_verify'),
  registration_id uuid not null,
  area_code text not null,
  issued_at timestamptz not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  replaced_at timestamptz
);
alter table public.qr_issues enable row level security;
revoke all on public.qr_issues from public, anon, authenticated;
create index qr_issues_area_date on public.qr_issues(area_code,issued_at);
alter table public.case_qr_tokens add column issue_id bigint unique references public.qr_issues;
-- Legacy expiration was generated as issuance + ten minutes.
do $$
declare old record; ledger bigint;
begin
  for old in select q.*,r.area_code from public.case_qr_tokens q
    join public.registration_cases r on r.id=q.registration_id loop
    insert into public.qr_issues(purpose,registration_id,area_code,issued_at,expires_at,consumed_at)
      values ('identity_verify',old.registration_id,old.area_code,old.expires_at-interval '10 minutes',old.expires_at,old.consumed_at)
      returning id into ledger;
    update public.case_qr_tokens set issue_id=ledger where token=old.token;
  end loop;
end $$;
alter table public.case_qr_tokens alter column issue_id set not null;

create function public.issue_case_qr_v2(p_registration_id uuid)
returns table(token uuid,expires_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare area text; issued timestamptz; expiry timestamptz; ledger bigint;
begin
  select r.area_code into area from public.registration_cases r
    where r.id=p_registration_id and r.owner_user_id=auth.uid() and r.status='assigned'
      and r.identity_confirmed_at is null
      and exists(select from public.kader_tasks t where t.registration_id=r.id and t.status='assigned')
    for update of r;
  if not found then raise exception 'Assigned case required' using errcode='42501'; end if;
  issued:=clock_timestamp(); expiry:=issued+interval '10 minutes';
  update public.qr_issues i set replaced_at=issued where i.id in (
    select q.issue_id from public.case_qr_tokens q where q.registration_id=p_registration_id
      and q.consumed_at is null and q.expires_at>issued);
  delete from public.case_qr_tokens q where q.registration_id=p_registration_id;
  insert into public.qr_issues(purpose,registration_id,area_code,issued_at,expires_at)
    values('identity_verify',p_registration_id,area,issued,expiry) returning id into ledger;
  return query insert into public.case_qr_tokens as q(registration_id,issued_by,expires_at,issue_id)
    values(p_registration_id,auth.uid(),expiry,ledger) returning q.token,q.expires_at;
end $$;
create or replace function public.issue_case_qr(p_registration_id uuid) returns uuid
language sql security definer set search_path='' as $$
  select token from public.issue_case_qr_v2(p_registration_id)
$$;

create or replace function public.preview_case_qr(p_token uuid)
returns table(task_id uuid,registration_id uuid,full_name text,person_type text,guardian_name text,
contact_phone text,visit_address text,area_code text,referral_code text)
language sql stable security definer set search_path='' as $$
 select t.id,r.id,r.full_name,r.person_type,r.guardian_name,r.contact_phone,r.visit_address,r.area_code,r.referral_code
 from public.case_qr_tokens q join public.registration_cases r on r.id=q.registration_id
 join public.kader_tasks t on t.registration_id=r.id and t.status='assigned' and t.kader_user_id=auth.uid()
 where q.token=p_token and q.expires_at>statement_timestamp() and q.consumed_at is null
 and q.issued_by=r.owner_user_id and r.status='assigned' and r.identity_confirmed_at is null
 and r.owner_user_id<>auth.uid()
 and exists(select from public.account_roles a where a.user_id=auth.uid() and a.role_code in ('admin','kader') and a.revoked_at is null)
 and not exists(select from public.households h where
    (h.primary_owner_user_id=auth.uid() or exists(select from public.household_members m where m.household_id=h.id and m.user_id=auth.uid()))
    and (h.primary_owner_user_id=r.owner_user_id or exists(select from public.household_members m where m.household_id=h.id and m.user_id=r.owner_user_id)))
$$;

create function private.lock_assigned_case_qr(p_token uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare cid uuid; task uuid;
begin
  select r.id into cid from public.registration_cases r where r.id=(
    select q.registration_id from public.case_qr_tokens q where q.token=p_token) for update;
  select t.id into task from public.kader_tasks t where t.registration_id=cid
    and t.status='assigned' and t.kader_user_id=auth.uid() for update;
  if task is null or not exists(select from public.preview_case_qr(p_token)) then
    raise exception 'Valid assigned QR required' using errcode='42501';
  end if;
  perform 1 from public.case_qr_tokens where token=p_token and consumed_at is null and expires_at>clock_timestamp() for update;
  if not found then raise exception 'Expired QR' using errcode='42501'; end if;
  return task;
end $$;
revoke all on function private.lock_assigned_case_qr(uuid) from public,anon,authenticated;

create function private.sync_qr_consumption() returns trigger language plpgsql security definer set search_path='' as $$
begin
  update public.qr_issues set consumed_at=new.consumed_at where id=new.issue_id;
  return new;
end $$;
revoke all on function private.sync_qr_consumption() from public,anon,authenticated;
create trigger qr_consumption after update of consumed_at on public.case_qr_tokens
for each row when (old.consumed_at is null and new.consumed_at is not null) execute function private.sync_qr_consumption();

-- Keep both public confirmation signatures and their distinct evidence rules.
-- Move existing implementations behind guarded entry points.
alter function public.confirm_case_identity(uuid,uuid,text,text,text,text) rename to qr_legacy_confirm_case_identity;
alter function public.qr_legacy_confirm_case_identity(uuid,uuid,text,text,text,text) set schema private;
revoke all on function private.qr_legacy_confirm_case_identity(uuid,uuid,text,text,text,text) from public,anon,authenticated;
create function public.confirm_case_identity(p_token uuid,p_photo_id uuid default null,p_full_name text default null,p_guardian_name text default null,p_contact_phone text default null,p_visit_address text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare task uuid;
begin
  task:=private.lock_assigned_case_qr(p_token);
  if p_photo_id is not null and not exists(select from public.identity_photos where id=p_photo_id and task_id=task and uploaded_by=auth.uid()) then raise exception 'Invalid evidence' using errcode='42501'; end if;
  return private.qr_legacy_confirm_case_identity(p_token,p_photo_id,p_full_name,p_guardian_name,p_contact_phone,p_visit_address);
end $$;
alter function public.confirm_case_identity(uuid,uuid,text,text,text,text,boolean,boolean) rename to qr_legacy_confirm_case_identity;
alter function public.qr_legacy_confirm_case_identity(uuid,uuid,text,text,text,text,boolean,boolean) set schema private;
revoke all on function private.qr_legacy_confirm_case_identity(uuid,uuid,text,text,text,text,boolean,boolean) from public,anon,authenticated;
create function public.confirm_case_identity(p_token uuid,p_photo_id uuid,p_full_name text,p_guardian_name text,p_contact_phone text,p_visit_address text,p_photo_consent boolean,p_ktp_checked boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare task uuid;
begin
  task:=private.lock_assigned_case_qr(p_token);
  if p_photo_id is not null and not exists(select from public.identity_photos where id=p_photo_id and task_id=task and uploaded_by=auth.uid()) then raise exception 'Invalid evidence' using errcode='42501'; end if;
  return private.qr_legacy_confirm_case_identity(p_token,p_photo_id,p_full_name,p_guardian_name,p_contact_phone,p_visit_address,p_photo_consent,p_ktp_checked);
end $$;
alter function public.reject_case_identity(uuid,text) rename to qr_legacy_reject_case_identity;
alter function public.qr_legacy_reject_case_identity(uuid,text) set schema private;
revoke all on function private.qr_legacy_reject_case_identity(uuid,text) from public,anon,authenticated;
create function public.reject_case_identity(p_token uuid,p_reason text) returns uuid language plpgsql security definer set search_path='' as $$
declare task uuid;
begin
  task:=private.lock_assigned_case_qr(p_token);
  return private.qr_legacy_reject_case_identity(p_token,p_reason);
end $$;
revoke all on function public.issue_case_qr(uuid) from public,anon;
grant execute on function public.issue_case_qr(uuid) to authenticated;
revoke all on function public.issue_case_qr_v2(uuid) from public,anon;
grant execute on function public.issue_case_qr_v2(uuid) to authenticated;
revoke all on function public.preview_case_qr(uuid) from public,anon;
grant execute on function public.preview_case_qr(uuid) to authenticated;
revoke all on function public.confirm_case_identity(uuid,uuid,text,text,text,text) from public,anon;
grant execute on function public.confirm_case_identity(uuid,uuid,text,text,text,text) to authenticated;
revoke all on function public.confirm_case_identity(uuid,uuid,text,text,text,text,boolean,boolean) from public,anon;
grant execute on function public.confirm_case_identity(uuid,uuid,text,text,text,text,boolean,boolean) to authenticated;
revoke all on function public.reject_case_identity(uuid,text) from public,anon;
grant execute on function public.reject_case_identity(uuid,text) to authenticated;
