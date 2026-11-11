-- DaraBaru registration service. No people or sample cases are seeded here.
-- Private business tables are accessed only through checked RPC functions.

create extension if not exists pgcrypto;

create table public.service_areas (
  code text primary key,
  name text not null,
  kind text not null check (kind in ('city', 'district', 'village')),
  parent_code text references public.service_areas(code),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.account_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role_code text not null check (role_code in ('citizen', 'kader', 'admin')),
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id),
  revoked_at timestamptz,
  primary key (user_id, role_code)
);

create table public.privacy_notices (
  version text primary key,
  title text not null,
  body text not null,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.registration_cases (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  person_type text not null check (person_type in ('adult', 'child')),
  guardian_name text,
  contact_phone text not null check (contact_phone ~ '^\+[1-9][0-9]{7,14}$'),
  visit_address text not null check (char_length(btrim(visit_address)) between 10 and 500),
  area_code text not null references public.service_areas(code),
  status text not null default 'pending' check (status in ('pending', 'assigned', 'needs_correction', 'verified')),
  notice_version text not null references public.privacy_notices(version),
  notice_accepted_at timestamptz not null,
  decision_note text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((person_type = 'child' and char_length(btrim(coalesce(guardian_name, ''))) between 2 and 120)
      or (person_type = 'adult' and guardian_name is null))
);
create index registration_cases_owner_idx on public.registration_cases(owner_user_id, created_at desc);
create index registration_cases_queue_idx on public.registration_cases(status, created_at);
create unique index registration_cases_one_adult_per_owner_idx
  on public.registration_cases(owner_user_id) where person_type = 'adult';

create table public.kader_tasks (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registration_cases(id),
  kader_user_id uuid not null references auth.users(id),
  assigned_by uuid not null references auth.users(id),
  kind text not null check (kind in ('visit', 'growth_followup', 'pregnancy_followup')),
  due_on date not null,
  status text not null default 'assigned' check (status in ('assigned', 'completed')),
  assigned_at timestamptz not null default now(),
  completed_at timestamptz
);
create unique index kader_tasks_one_open_idx on public.kader_tasks(registration_id)
  where status = 'assigned';
create index kader_tasks_assignee_idx on public.kader_tasks(kader_user_id, due_on);

create table public.field_reports (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null unique references public.kader_tasks(id),
  submitted_by uuid not null references auth.users(id),
  outcome text not null check (outcome in ('met', 'reschedule', 'not_met', 'refer_to_professional')),
  followup text not null check (char_length(btrim(followup)) between 2 and 240),
  note text check (char_length(note) <= 500),
  submitted_at timestamptz not null default now()
);

create table public.audit_events (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id),
  action text not null,
  object_type text not null,
  object_id uuid not null,
  occurred_at timestamptz not null default now()
);
create index audit_events_object_idx on public.audit_events(object_type, object_id, occurred_at);

alter table public.service_areas enable row level security;
alter table public.account_roles enable row level security;
alter table public.privacy_notices enable row level security;
alter table public.registration_cases enable row level security;
alter table public.kader_tasks enable row level security;
alter table public.field_reports enable row level security;
alter table public.audit_events enable row level security;

revoke all on public.service_areas, public.account_roles, public.privacy_notices,
  public.registration_cases, public.kader_tasks, public.field_reports,
  public.audit_events from anon, authenticated;
revoke all on sequence public.audit_events_id_seq from anon, authenticated;

-- Geographic reference hierarchy. Codes remain stable as coverage expands.
insert into public.service_areas(code, name, kind, parent_code) values
  ('tangerang-city', 'Kota Tangerang', 'city', null),
  ('cipondoh', 'Cipondoh', 'district', 'tangerang-city'),
  ('cipondoh-indah', 'Cipondoh Indah', 'village', 'cipondoh');

create function public.my_roles()
returns table(role_code text)
language sql stable security definer set search_path = ''
as $$
  select ar.role_code from public.account_roles ar
  where ar.user_id = (select auth.uid()) and ar.revoked_at is null;
$$;

create function public.active_privacy_notice()
returns table(version text, title text, body text)
language sql stable security definer set search_path = ''
as $$
  select n.version, n.title, n.body from public.privacy_notices n
  where n.published_at is not null and n.published_at <= now()
  order by n.published_at desc limit 1;
$$;

create function public.active_service_areas()
returns table(code text, name text, kind text, parent_code text)
language sql stable security definer set search_path = ''
as $$
  select a.code, a.name, a.kind, a.parent_code
  from public.service_areas a where a.active order by a.kind, a.name;
$$;

create function public.submit_registration(
  p_full_name text, p_person_type text, p_guardian_name text,
  p_contact_phone text, p_visit_address text,
  p_area_code text, p_notice_version text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_id uuid;
begin
  if v_actor is null or not exists (
    select 1 from auth.users u where u.id = v_actor and u.email_confirmed_at is not null
  ) then raise exception 'Verified sign-in required' using errcode = '42501'; end if;
  if p_full_name is null or char_length(btrim(p_full_name)) not between 2 and 120
    or p_person_type not in ('adult', 'child')
    or (p_person_type = 'child' and (p_guardian_name is null or char_length(btrim(p_guardian_name)) not between 2 and 120))
    or (p_person_type = 'adult' and p_guardian_name is not null)
    or p_contact_phone is null or p_contact_phone !~ '^\+[1-9][0-9]{7,14}$'
    or p_visit_address is null or char_length(btrim(p_visit_address)) not between 10 and 500
  then raise exception 'Invalid registration fields' using errcode = '22023'; end if;
  if not exists (select 1 from public.service_areas a where a.code = p_area_code and a.active and a.kind = 'village')
  then raise exception 'Service area unavailable' using errcode = '22023'; end if;
  if not exists (select 1 from public.privacy_notices n where n.version = p_notice_version and n.published_at <= now())
  then raise exception 'Privacy notice unavailable' using errcode = '22023'; end if;
  insert into public.registration_cases(owner_user_id, full_name, person_type, guardian_name,
    contact_phone, visit_address,
    area_code, notice_version, notice_accepted_at)
  values (v_actor, btrim(p_full_name), p_person_type, nullif(btrim(p_guardian_name), ''),
    p_contact_phone, btrim(p_visit_address),
    p_area_code, p_notice_version, now()) returning id into v_id;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'registration.submitted', 'registration', v_id);
  return v_id;
end;
$$;

create function public.list_registrations()
returns setof public.registration_cases
language sql stable security definer set search_path = ''
as $$
  select r.* from public.registration_cases r
  where (select auth.uid()) is not null and
    (r.owner_user_id = (select auth.uid()) or exists (
      select 1 from public.account_roles ar where ar.user_id = (select auth.uid())
        and ar.role_code = 'admin' and ar.revoked_at is null
    ))
  order by r.created_at desc;
$$;

create function public.list_kader_directory()
returns table(user_id uuid, display_name text)
language sql stable security definer set search_path = ''
as $$
  select u.id, coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), u.email)
  from auth.users u join public.account_roles ar on ar.user_id = u.id
  where (select auth.uid()) is not null and ar.role_code = 'kader'
    and ar.revoked_at is null and exists (
      select 1 from public.account_roles me where me.user_id = (select auth.uid())
        and me.role_code = 'admin' and me.revoked_at is null
    ) order by 2;
$$;

create function public.grant_kader_by_email(p_email text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_target uuid;
begin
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

create function public.revoke_kader_by_email(p_email text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_target uuid;
begin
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

create function public.list_kader_tasks()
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
  where (select auth.uid()) is not null and (
    (t.kader_user_id = (select auth.uid()) and exists (
      select 1 from public.account_roles ar where ar.user_id = (select auth.uid())
        and ar.role_code = 'kader' and ar.revoked_at is null
    )) or exists (
      select 1 from public.account_roles ar where ar.user_id = (select auth.uid())
        and ar.role_code = 'admin' and ar.revoked_at is null
    )
  ) order by t.due_on, t.assigned_at;
$$;

create function public.assign_kader_task(p_registration_id uuid, p_kader_user_id uuid,
  p_kind text, p_due_on date) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_id uuid; v_status text;
begin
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

create function public.reassign_kader_task(p_task_id uuid, p_kader_user_id uuid,
  p_due_on date) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_registration_id uuid;
begin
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

create function public.complete_kader_task(p_task_id uuid, p_outcome text,
  p_followup text, p_note text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_registration_id uuid;
begin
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

create function public.review_registration(p_registration_id uuid,
  p_status text, p_note text) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid(); v_current text;
begin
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
    reviewed_by = v_actor, reviewed_at = now(), updated_at = now()
  where id = p_registration_id;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'registration.' || p_status, 'registration', p_registration_id);
end;
$$;

revoke all on function public.my_roles(), public.active_privacy_notice(),
  public.active_service_areas(), public.submit_registration(text,text,text,text,text,text,text),
  public.list_registrations(), public.list_kader_directory(), public.list_kader_tasks(),
  public.grant_kader_by_email(text), public.revoke_kader_by_email(text),
  public.assign_kader_task(uuid,uuid,text,date),
  public.reassign_kader_task(uuid,uuid,date),
  public.complete_kader_task(uuid,text,text,text),
  public.review_registration(uuid,text,text) from public, anon, authenticated;
grant execute on function public.my_roles(), public.active_privacy_notice(),
  public.active_service_areas(), public.submit_registration(text,text,text,text,text,text,text),
  public.list_registrations(), public.list_kader_directory(), public.list_kader_tasks(),
  public.grant_kader_by_email(text), public.revoke_kader_by_email(text),
  public.assign_kader_task(uuid,uuid,text,date),
  public.reassign_kader_task(uuid,uuid,date),
  public.complete_kader_task(uuid,text,text,text),
  public.review_registration(uuid,text,text) to authenticated;
grant execute on function public.active_privacy_notice(), public.active_service_areas() to anon;
