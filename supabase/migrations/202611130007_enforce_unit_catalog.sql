-- Membership is scoped to the selected unit. Management mandates are separate.
create or replace function public.my_form_input(p_unit uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select public.form_admin() or exists (
    select from public.posyandu_kader_members m where m.posyandu_id=p_unit and m.status='active'
      and (m.user_id=auth.uid() or (m.user_id is null and lower(m.email)=lower(nullif(auth.jwt()->>'email',''))))
  ) or exists (
    select from public.posyandu_units u where u.id=p_unit and
      (u.leader_user_id=auth.uid() or (u.leader_user_id is null and lower(u.leader_email)=lower(nullif(auth.jwt()->>'email',''))))
  )
$$;
create or replace function public.my_form_units() returns table(id uuid,name text,can_manage boolean)
language sql stable security definer set search_path='' as $$
 select u.id,u.name,public.form_admin() or coalesce(d.enabled,false)
   or u.leader_user_id=auth.uid() or (u.leader_user_id is null and lower(u.leader_email)=lower(nullif(auth.jwt()->>'email','')))
   or exists(select from public.posyandu_kader_members m where m.posyandu_id=u.id and m.role='ketua'
     and m.status='active' and (m.user_id=auth.uid() or (m.user_id is null and lower(m.email)=lower(nullif(auth.jwt()->>'email','')))))
 from public.posyandu_units u left join public.unit_form_mandates d on d.unit_id=u.id and d.officer_id=auth.uid()
 where public.my_form_input(u.id) or coalesce(d.enabled,false) order by u.name,u.id
$$;
create or replace function public.check_unit_form_submission() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.unit_id is null or auth.uid() is null or not public.my_form_input(new.unit_id) then
   raise exception 'Akses pengisian Posyandu belum tersedia.' using errcode='42501';
 end if;
 if not exists(select from public.posyandu_form_settings s join public.kader_form_templates t
   on t.id=s.template_id where s.unit_id=new.unit_id and s.template_id=new.template_id and s.enabled and t.active) then
   raise exception 'Formulir sedang ditutup.' using errcode='42501';
 end if;
 new.kader_user_id:=auth.uid();
 return new;
end $$;
