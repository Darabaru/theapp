-- Short-lived one-use QR, private photo proof, and an immutable edit trail.
create table public.case_qr_tokens (
  token uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registration_cases(id) on delete cascade,
  issued_by uuid not null references auth.users(id),
  expires_at timestamptz not null default now() + interval '10 minutes',
  consumed_at timestamptz
);
create index case_qr_tokens_case_idx on public.case_qr_tokens(registration_id, expires_at);

create table public.identity_photos (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null unique references public.kader_tasks(id) on delete cascade,
  mime_type text not null check (mime_type in ('image/jpeg','image/webp')),
  photo_bytes bytea not null check (octet_length(photo_bytes) between 1000 and 250000),
  uploaded_by uuid not null references auth.users(id),
  uploaded_at timestamptz not null default now()
);
create table public.case_edit_events (
  id bigint generated always as identity primary key,
  registration_id uuid not null references public.registration_cases(id) on delete cascade,
  actor_user_id uuid not null references auth.users(id),
  before_values jsonb not null,
  after_values jsonb not null,
  edited_at timestamptz not null default now()
);
create index case_edit_events_case_idx on public.case_edit_events(registration_id, edited_at);

alter table public.registration_cases
  add column identity_confirmed_at timestamptz,
  add column identity_confirmed_by uuid references auth.users(id),
  add column identity_photo_id uuid references public.identity_photos(id);

alter table public.case_qr_tokens enable row level security;
alter table public.identity_photos enable row level security;
alter table public.case_edit_events enable row level security;
revoke all on public.case_qr_tokens, public.identity_photos, public.case_edit_events
  from anon, authenticated;
revoke all on sequence public.case_edit_events_id_seq from anon, authenticated;

create function public.issue_case_qr(p_registration_id uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_token uuid;
begin
  if v_actor is null or not exists (
    select 1 from public.registration_cases r where r.id = p_registration_id
      and r.owner_user_id = v_actor and r.status = 'assigned'
  ) then raise exception 'Assigned case required' using errcode = '42501'; end if;
  delete from public.case_qr_tokens where registration_id = p_registration_id
    and issued_by = v_actor;
  insert into public.case_qr_tokens(registration_id,issued_by)
    values (p_registration_id,v_actor) returning token into v_token;
  return v_token;
end;
$$;

create function public.preview_case_qr(p_token uuid)
returns table(task_id uuid, registration_id uuid, full_name text, person_type text,
  guardian_name text, contact_phone text, visit_address text, area_code text)
language sql stable security definer set search_path = ''
as $$
  select t.id, r.id, r.full_name, r.person_type, r.guardian_name,
    r.contact_phone, r.visit_address, r.area_code
  from public.case_qr_tokens q
  join public.registration_cases r on r.id = q.registration_id
  join public.kader_tasks t on t.registration_id = r.id
  join public.account_roles ar on ar.user_id = auth.uid()
    and ar.role_code = 'kader' and ar.revoked_at is null
  where q.token = p_token and q.expires_at > now() and q.consumed_at is null
    and q.issued_by = r.owner_user_id and r.status = 'assigned'
    and t.kader_user_id = auth.uid() and t.status = 'assigned'
    and auth.jwt()->>'aal' = 'aal2'
  limit 1;
$$;

create function public.upload_identity_photo(p_task_id uuid, p_mime_type text,
  p_photo_base64 text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_photo bytea; v_id uuid;
begin
  if v_actor is null or auth.jwt()->>'aal' <> 'aal2' or not exists (
    select 1 from public.kader_tasks t join public.account_roles ar
      on ar.user_id = v_actor and ar.role_code = 'kader' and ar.revoked_at is null
    where t.id = p_task_id and t.kader_user_id = v_actor and t.status = 'assigned'
  ) then raise exception 'Verified assigned kader required' using errcode = '42501'; end if;
  if p_mime_type not in ('image/jpeg','image/webp') or char_length(p_photo_base64) > 350000
  then raise exception 'Invalid photo' using errcode = '22023'; end if;
  v_photo := decode(p_photo_base64,'base64');
  if octet_length(v_photo) not between 1000 and 250000 or not (
    (p_mime_type = 'image/jpeg' and substring(v_photo from 1 for 3) = decode('ffd8ff','hex'))
    or (p_mime_type = 'image/webp' and substring(v_photo from 1 for 4) = convert_to('RIFF','UTF8')
      and substring(v_photo from 9 for 4) = convert_to('WEBP','UTF8'))
  ) then raise exception 'Invalid photo bytes' using errcode = '22023'; end if;
  insert into public.identity_photos(task_id,mime_type,photo_bytes,uploaded_by)
  values(p_task_id,p_mime_type,v_photo,v_actor)
  on conflict (task_id) do update set mime_type=excluded.mime_type,
    photo_bytes=excluded.photo_bytes, uploaded_by=excluded.uploaded_by, uploaded_at=now()
  returning id into v_id;
  return v_id;
end;
$$;

create function public.confirm_case_identity(p_token uuid, p_photo_id uuid,
  p_full_name text, p_guardian_name text, p_contact_phone text,
  p_visit_address text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_task uuid; v_case uuid; v_before jsonb;
begin
  if v_actor is null or auth.jwt()->>'aal' <> 'aal2' then
    raise exception 'Two-step verification required' using errcode='42501'; end if;
  select t.id,r.id,to_jsonb(r) into v_task,v_case,v_before
  from public.case_qr_tokens q
  join public.registration_cases r on r.id=q.registration_id
  join public.kader_tasks t on t.registration_id=r.id
  join public.account_roles ar on ar.user_id=v_actor and ar.role_code='kader' and ar.revoked_at is null
  where q.token=p_token and q.expires_at>now() and q.consumed_at is null
    and q.issued_by=r.owner_user_id and r.status='assigned'
    and t.kader_user_id=v_actor and t.status='assigned'
  for update of q,r,t;
  if v_case is null or not exists (select 1 from public.identity_photos p
    where p.id=p_photo_id and p.task_id=v_task and p.uploaded_by=v_actor)
  then raise exception 'Valid QR and photo required' using errcode='42501'; end if;
  if p_full_name is null or char_length(btrim(p_full_name)) not between 2 and 120
    or p_contact_phone is null or p_contact_phone !~ '^\+[1-9][0-9]{7,14}$'
    or p_visit_address is null or char_length(btrim(p_visit_address)) not between 10 and 500
    or ((v_before->>'person_type')='child' and char_length(btrim(coalesce(p_guardian_name,''))) not between 2 and 120)
  then raise exception 'Invalid identity details' using errcode='22023'; end if;
  update public.registration_cases set full_name=btrim(p_full_name),
    guardian_name=case when person_type='child' then btrim(p_guardian_name) else null end,
    contact_phone=p_contact_phone, visit_address=btrim(p_visit_address),
    identity_confirmed_at=now(),identity_confirmed_by=v_actor,
    identity_photo_id=p_photo_id,updated_at=now() where id=v_case;
  insert into public.case_edit_events(registration_id,actor_user_id,before_values,after_values)
  select v_case,v_actor,
    jsonb_build_object('full_name',v_before->>'full_name','guardian_name',v_before->>'guardian_name',
      'contact_phone',v_before->>'contact_phone','visit_address',v_before->>'visit_address'),
    jsonb_build_object('full_name',r.full_name,'guardian_name',r.guardian_name,
      'contact_phone',r.contact_phone,'visit_address',r.visit_address)
  from public.registration_cases r where r.id=v_case;
  insert into public.field_reports(task_id,submitted_by,outcome,followup,note)
    values(v_task,v_actor,'met','Identitas diperiksa langsung dan foto bersama tersimpan',null);
  update public.kader_tasks set status='completed',completed_at=now() where id=v_task;
  update public.case_qr_tokens set consumed_at=now() where token=p_token;
  insert into public.audit_events(actor_user_id,action,object_type,object_id)
    values(v_actor,'identity.confirmed','registration',v_case);
  return v_case;
end;
$$;

create function public.list_case_edits(p_registration_id uuid)
returns table(edited_at timestamptz, actor_user_id uuid,
  before_values jsonb, after_values jsonb)
language sql stable security definer set search_path = ''
as $$
  select e.edited_at,e.actor_user_id,e.before_values,e.after_values
  from public.case_edit_events e join public.account_roles ar
    on ar.user_id=auth.uid() and ar.role_code='admin' and ar.revoked_at is null
  where e.registration_id=p_registration_id and auth.jwt()->>'aal'='aal2'
  order by e.edited_at desc;
$$;

create function public.get_identity_photo(p_registration_id uuid)
returns table(mime_type text, photo_base64 text)
language sql stable security definer set search_path = ''
as $$
  select p.mime_type,encode(p.photo_bytes,'base64')
  from public.registration_cases r join public.identity_photos p on p.id=r.identity_photo_id
  join public.account_roles ar on ar.user_id=auth.uid()
    and ar.role_code='admin' and ar.revoked_at is null
  where r.id=p_registration_id and auth.jwt()->>'aal'='aal2';
$$;

-- Final review also requires identity confirmation by the assigned kader.
create or replace function public.review_registration(p_registration_id uuid,
  p_status text, p_note text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_current text;
begin
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' or v_actor is null or not exists (
    select 1 from public.account_roles ar where ar.user_id=v_actor
      and ar.role_code='admin' and ar.revoked_at is null)
  then raise exception 'Verified admin required' using errcode='42501'; end if;
  if p_status not in ('verified','needs_correction') or p_note is null
    or char_length(btrim(p_note)) not between 5 and 500
  then raise exception 'Invalid review' using errcode='22023'; end if;
  select r.status into v_current from public.registration_cases r
    where r.id=p_registration_id for update;
  if v_current not in ('pending','assigned','needs_correction')
  then raise exception 'Registration unavailable for review' using errcode='22023'; end if;
  if p_status='verified' and not exists (
    select 1 from public.registration_cases r join public.kader_tasks t
      on t.registration_id=r.id and t.status='completed'
    where r.id=p_registration_id and r.identity_confirmed_at is not null)
  then raise exception 'Kader identity confirmation required' using errcode='22023'; end if;
  update public.registration_cases set status=p_status,decision_note=btrim(p_note),
    reviewed_by=v_actor,reviewed_at=now(),updated_at=now(),
    closed_at=case when p_status='verified' then now() else null end,
    retention_due_at=case when p_status='verified' then now()+interval '90 days' else null end
  where id=p_registration_id;
  insert into public.audit_events(actor_user_id,action,object_type,object_id)
    values(v_actor,'registration.'||p_status,'registration',p_registration_id);
end;
$$;

revoke all on function public.issue_case_qr(uuid), public.preview_case_qr(uuid),
  public.upload_identity_photo(uuid,text,text),
  public.confirm_case_identity(uuid,uuid,text,text,text,text),
  public.list_case_edits(uuid), public.get_identity_photo(uuid)
  from public, anon, authenticated;
grant execute on function public.issue_case_qr(uuid), public.preview_case_qr(uuid),
  public.upload_identity_photo(uuid,text,text),
  public.confirm_case_identity(uuid,uuid,text,text,text,text),
  public.list_case_edits(uuid), public.get_identity_photo(uuid) to authenticated;
