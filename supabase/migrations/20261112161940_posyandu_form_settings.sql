-- Per-unit switches. Existing units keep their catalog until the chair edits it.
create table public.posyandu_form_settings (
  unit_id uuid not null references public.posyandu_units(id),
  template_id text not null references public.kader_form_templates(id),
  enabled boolean not null,
  changed_by uuid not null references auth.users(id),
  changed_at timestamptz not null default now(),
  primary key (unit_id, template_id)
);
alter table public.posyandu_form_settings enable row level security;
revoke all on public.posyandu_form_settings from public, anon, authenticated;
alter table public.kader_form_submissions add column unit_id uuid references public.posyandu_units(id);

create function public.my_form_units()
returns table(id uuid, name text, can_manage boolean)
language sql stable security definer set search_path = '' as $$
  select u.id, u.name, coalesce(u.leader_user_id = auth.uid(), false) or a.is_admin
  from public.posyandu_units u
  cross join lateral (select exists(select 1 from public.account_roles r where r.user_id=auth.uid() and r.role_code='admin' and r.revoked_at is null) is_admin) a
  where a.is_admin or u.leader_user_id=auth.uid() or exists(
    select 1 from public.posyandu_kader_members m where m.user_id=auth.uid() and m.posyandu_id=u.id and m.status='active'
  ) order by u.name,u.id
$$;
create function public.unit_form_catalog(p_unit uuid)
returns table(template_id text, enabled boolean)
language sql stable security definer set search_path = '' as $$
  select t.id,coalesce(s.enabled,true) from public.kader_form_templates t
  left join public.posyandu_form_settings s on s.template_id=t.id and s.unit_id=p_unit
  where t.active and exists(select 1 from public.my_form_units() u where u.id=p_unit)
$$;
create function public.set_unit_form(p_unit uuid,p_template text,p_enabled boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from public.my_form_units() u where u.id=p_unit and u.can_manage)
    then raise exception 'Pengaturan hanya tersedia untuk pengelola unit.'; end if;
  insert into public.posyandu_form_settings(unit_id,template_id,enabled,changed_by)
  values(p_unit,p_template,p_enabled,auth.uid())
  on conflict(unit_id,template_id) do update set enabled=excluded.enabled,changed_by=excluded.changed_by,changed_at=now();
end $$;
create function public.check_unit_form_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.unit_id is null then
    select u.id into new.unit_id from public.my_form_units() u where (select count(*) from public.my_form_units())=1;
  end if;
  if not exists(select 1 from public.unit_form_catalog(new.unit_id) f where f.template_id=new.template_id and f.enabled)
    then raise exception 'Pilih Posyandu dengan formulir yang masih dibuka.'; end if;
  return new;
end $$;
create trigger enforce_unit_form before insert on public.kader_form_submissions
for each row execute function public.check_unit_form_submission();
revoke all on function public.my_form_units(), public.unit_form_catalog(uuid), public.set_unit_form(uuid,text,boolean), public.check_unit_form_submission() from public,anon;
grant execute on function public.my_form_units(), public.unit_form_catalog(uuid), public.set_unit_form(uuid,text,boolean) to authenticated;
