create extension if not exists btree_gist with schema extensions;
create table public.kader_types (
 code text primary key, name text not null, active boolean not null default false
);
insert into public.kader_types values
 ('posyandu','Posyandu',true),('jumantik','Jumantik',false),('tpk','Tim Pendamping Keluarga',false),
 ('dasawisma','Dasawisma / PKK',false),('psm','Pekerja Sosial Masyarakat',false);
create table public.posyandu_service_fields(code text primary key,name text not null);
insert into public.posyandu_service_fields values
 ('pendidikan','Pendidikan'),('kesehatan','Kesehatan'),('pu','Pekerjaan umum'),
 ('perumahan','Perumahan rakyat'),('trantib','Ketenteraman, ketertiban umum, dan pelindungan masyarakat'),('sosial','Sosial');
alter table public.posyandu_units add column village_code text references public.service_areas(code);
create function public.resolve_posyandu_village() returns trigger language plpgsql security definer set search_path='' as $$
begin
 select case when count(*)=1 then min(v.code) end into new.village_code
 from public.service_areas v join public.service_areas d on d.code=v.parent_code and d.kind='district'
 join public.service_areas c on c.code=d.parent_code and c.kind='city'
 where v.kind='village' and lower(trim(v.name))=lower(trim(new.subdistrict))
 and lower(trim(d.name))=lower(trim(new.district)) and lower(trim(c.name))=lower(trim(new.city));
 return new;
end $$;
create trigger sync_posyandu_village before insert or update of subdistrict,district,city,village_code on public.posyandu_units for each row execute function public.resolve_posyandu_village();
update public.posyandu_units set village_code=null;

-- Each row is a dated classification, separate from the existing roster and input rights.
create table public.kader_classifications (
 id uuid primary key default gen_random_uuid(),
 member_id uuid not null references public.posyandu_kader_members(id),
 type_code text not null references public.kader_types(code),
 field_code text references public.posyandu_service_fields(code),
 effective_from date not null, effective_until date,
 decision_reference text not null check(length(trim(decision_reference))>0),
 recorded_by uuid not null references auth.users(id),
 check(effective_until is null or effective_until >= effective_from),
 check(field_code is null or type_code='posyandu'),
 exclude using gist(member_id with =, type_code with =, daterange(effective_from,effective_until,'[]') with &&)
);
create table public.kader_dashboard_scopes(
 viewer_id uuid references auth.users(id),area_code text references public.service_areas(code),primary key(viewer_id,area_code)
);
alter table public.kader_types enable row level security;
alter table public.posyandu_service_fields enable row level security;
alter table public.kader_classifications enable row level security;
alter table public.kader_dashboard_scopes enable row level security;
revoke all on public.kader_types,public.posyandu_service_fields,public.kader_classifications,public.kader_dashboard_scopes from public,anon,authenticated;

create function public.kader_area_summary()
returns table(level text,area text,unit_count bigint,active_members bigint,unique_accounts bigint,unlinked bigint,field_unconfirmed bigint)
language sql stable security definer set search_path='' as $$
 with allowed as (
 select u.*,v.name village_name,d.name district_name,c.name city_name
 from public.posyandu_units u left join public.service_areas v on v.code=u.village_code
 left join public.service_areas d on d.code=v.parent_code left join public.service_areas c on c.code=d.parent_code
 where public.form_admin() or exists(select from public.kader_dashboard_scopes s where s.viewer_id=auth.uid() and s.area_code in(v.code,d.code,c.code))
 or exists(select from public.unit_form_mandates m where m.unit_id=u.id and m.officer_id=auth.uid() and m.enabled)
 ), base as (
 select a.id unit,m.id member,m.user_id,cl.field_code,
 coalesce(a.city_name,'Wilayah belum dipadankan') city,coalesce(a.district_name,a.district) district,coalesce(a.village_name,a.subdistrict) village,a.rw
 from allowed a left join public.posyandu_kader_members m on m.posyandu_id=a.id and m.status='active'
 left join public.kader_classifications cl on cl.member_id=m.id and cl.type_code='posyandu' and current_date <@ daterange(cl.effective_from,cl.effective_until,'[]')
 )
 select g.kind,g.label,count(distinct unit),count(distinct member),count(distinct user_id),
 count(distinct member) filter(where user_id is null),count(distinct member) filter(where field_code is null)
 from base cross join lateral (values ('Kota',city),('Kecamatan',city||' / '||district),
 ('Kelurahan',city||' / '||district||' / '||village),('RW',city||' / '||district||' / '||village||' / RW '||rw)) g(kind,label)
 group by g.kind,g.label order by g.kind,g.label
$$;
revoke all on function public.kader_area_summary() from public,anon;
grant execute on function public.kader_area_summary() to authenticated;

create function public.record_posyandu_field(p_member uuid,p_field text,p_start date,p_reference text)
returns void language plpgsql security definer set search_path='' as $$
declare unit uuid; previous public.kader_classifications%rowtype;
begin
 select posyandu_id into unit from public.posyandu_kader_members where id=p_member and status='active' for update;
 if not exists(select from public.my_form_units() u where u.id=unit and u.can_manage) then raise exception 'Tidak berwenang';end if;
 if p_start>current_date then raise exception 'Tanggal belum berlaku';end if;
 select * into previous from public.kader_classifications where member_id=p_member and type_code='posyandu' and effective_until is null for update;
 if found then
   if p_start<=previous.effective_from then raise exception 'Tanggal harus sesudah penetapan sebelumnya';end if;
   update public.kader_classifications set effective_until=p_start-1 where id=previous.id;
 end if;
 insert into public.kader_classifications(member_id,type_code,field_code,effective_from,decision_reference,recorded_by)
 values(p_member,'posyandu',p_field,p_start,trim(p_reference),auth.uid());
end $$;
create function public.kader_classification_options()
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('fields',(select jsonb_agg(jsonb_build_object('code',code,'name',name) order by name) from public.posyandu_service_fields),
 'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'name',m.full_name,'unit',u.name,'field',sf.name) order by u.name,m.full_name)
 from public.my_form_units() u join public.posyandu_kader_members m on m.posyandu_id=u.id and m.status='active'
 left join public.kader_classifications cl on cl.member_id=m.id and cl.type_code='posyandu' and current_date <@ daterange(cl.effective_from,cl.effective_until,'[]')
 left join public.posyandu_service_fields sf on sf.code=cl.field_code where u.can_manage),'[]'::jsonb))
$$;
create function public.set_kader_dashboard_scope(p_email text,p_area text,p_enable boolean)
returns void language plpgsql security definer set search_path='' as $$
declare uid uuid;
begin
 if not public.form_admin() then raise exception 'Hanya admin';end if;
 select id into strict uid from auth.users where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null;
 if p_enable then insert into public.kader_dashboard_scopes values(uid,p_area) on conflict do nothing;
 else delete from public.kader_dashboard_scopes where viewer_id=uid and area_code=p_area;end if;
end $$;
revoke all on function public.record_posyandu_field(uuid,text,date,text),public.kader_classification_options(),public.set_kader_dashboard_scope(text,text,boolean) from public,anon;
grant execute on function public.record_posyandu_field(uuid,text,date,text),public.kader_classification_options(),public.set_kader_dashboard_scope(text,text,boolean) to authenticated;
