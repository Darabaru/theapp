create table public.unit_form_mandates (
 unit_id uuid references public.posyandu_units(id), officer_id uuid references auth.users(id),
 enabled boolean not null, changed_by uuid not null references auth.users(id), changed_at timestamptz not null default now(),
 primary key(unit_id,officer_id)
);
create table public.unit_input_permissions (
 unit_id uuid references public.posyandu_units(id), kader_id uuid references auth.users(id),
 enabled boolean not null, changed_by uuid not null references auth.users(id), changed_at timestamptz not null default now(),
 primary key(unit_id,kader_id)
);
alter table public.unit_form_mandates enable row level security;
alter table public.unit_input_permissions enable row level security;
revoke all on public.unit_input_permissions,public.unit_form_mandates from public,anon,authenticated;

create function public.form_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.account_roles where user_id=auth.uid() and role_code='admin' and revoked_at is null)
$$;
create or replace function public.my_form_units()
returns table(id uuid,name text,can_manage boolean)
language sql stable security definer set search_path='' as $$
 select u.id,u.name,public.form_admin() or coalesce(d.enabled,false)
 from public.posyandu_units u left join public.unit_form_mandates d on d.unit_id=u.id and d.officer_id=auth.uid()
 where public.form_admin() or d.enabled or u.leader_user_id=auth.uid() or exists(
 select from public.posyandu_kader_members m where m.user_id=auth.uid() and m.posyandu_id=u.id and m.status='active')
 order by u.name,u.id
$$;
create function public.set_form_mandate(p_unit uuid,p_email text,p_enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
declare officer uuid;
begin
 if not public.form_admin() then raise exception 'Hanya admin DaraBaru dapat memberi mandat.';end if;
 select id into officer from auth.users where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null;
 if officer is null then raise exception 'Akun petugas terverifikasi belum ditemukan.';end if;
 insert into public.unit_form_mandates values(p_unit,officer,p_enabled,auth.uid(),now())
 on conflict(unit_id,officer_id) do update set enabled=excluded.enabled,changed_by=excluded.changed_by,changed_at=now();
end $$;
create function public.form_roster(p_unit uuid)
returns table(kader_id uuid,label text,enabled boolean)
language sql stable security definer set search_path='' as $$
 with members as (
 select m.user_id,m.full_name from public.posyandu_kader_members m where m.posyandu_id=p_unit and m.status='active' and m.user_id is not null
 union all select u.leader_user_id,u.leader_name from public.posyandu_units u where u.id=p_unit and u.status='verified' and u.leader_user_id is not null
 )
 select m.user_id,min(m.full_name),coalesce(p.enabled,false) from members m
 left join public.unit_input_permissions p on p.unit_id=p_unit and p.kader_id=m.user_id
 where m.user_id=auth.uid() or exists(select from public.my_form_units() u where u.id=p_unit and u.can_manage)
 group by m.user_id,p.enabled order by min(m.full_name)
$$;
create function public.set_form_input(p_unit uuid,p_kader uuid,p_enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from public.my_form_units() u where u.id=p_unit and u.can_manage)
 or not exists(select from public.form_roster(p_unit) where kader_id=p_kader)
 then raise exception 'Perubahan izin tidak tersedia.';end if;
 insert into public.unit_input_permissions values(p_unit,p_kader,p_enabled,auth.uid(),now())
 on conflict(unit_id,kader_id) do update set enabled=excluded.enabled,changed_by=excluded.changed_by,changed_at=now();
end $$;
create function public.my_form_input(p_unit uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.form_roster(p_unit) where kader_id=auth.uid() and enabled)
$$;
create or replace function public.check_unit_form_submission()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.unit_id is null then
 select u.id into new.unit_id from public.my_form_units() u where (select count(*) from public.my_form_units())=1;
 end if;
 if new.kader_user_id is distinct from auth.uid() or not public.my_form_input(new.unit_id)
 then raise exception 'Izin input kader belum aktif untuk Posyandu ini.';end if;
 if not exists(select from public.unit_form_catalog(new.unit_id) where template_id=new.template_id and enabled)
 then raise exception 'Formulir sedang ditutup di Posyandu ini.';end if;
 return new;
end $$;
revoke all on function public.form_admin(),public.set_form_mandate(uuid,text,boolean),public.form_roster(uuid),public.set_form_input(uuid,uuid,boolean),public.my_form_input(uuid) from public,anon;
grant execute on function public.form_admin(),public.set_form_mandate(uuid,text,boolean),public.form_roster(uuid),public.set_form_input(uuid,uuid,boolean),public.my_form_input(uuid) to authenticated;
