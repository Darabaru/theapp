begin;
do $$
declare owner_id uuid:=gen_random_uuid(); outsider uuid:=gen_random_uuid(); unit_id uuid; home_id uuid; mem_id uuid; result jsonb; sig regprocedure;
begin
 insert into auth.users(id,email,email_confirmed_at) values(owner_id,owner_id||'@example.invalid',now()),(outsider,outsider||'@example.invalid',now());
 select id into strict unit_id from public.posyandu_units limit 1;
 insert into public.account_roles(user_id,role_code) values(owner_id,'kader');
 insert into public.posyandu_kader_members(posyandu_id,user_id,full_name,email,phone,role,status)
 values(unit_id,owner_id,'QA',owner_id||'@example.invalid','08000000000','kader_posyandu','active');
 insert into public.households(head_name,address_street,rt,rw,subdistrict,district,contact_phone,primary_owner_user_id,posyandu_id)
 values('QA','Alamat QA','01','01','QA','QA','08000000000',owner_id,unit_id) returning id into home_id;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 result:=public.save_household_member(p_household_id=>home_id,p_nik=>'0000000000000001',p_full_name=>'QA anak',p_relationship=>'anak',p_gender=>'L',p_birth_date=>(current_date-interval '2 years')::date);
 mem_id:=(result->>'member_id')::uuid;
 result:=public.rpc_posyandu_fast_record_balita(unit_id,null,mem_id,'QA anak',(current_date-interval '2 years')::date,'L','QA','01','01',10,80,'BERDIRI');
 if result->>'growth_status'<>'PENDING_REVIEW' or result->>'haz_score' is not null then raise exception 'Unvalidated classification'; end if;
 perform set_config('request.jwt.claim.sub',outsider::text,true);
 begin
 perform public.save_household_member(p_household_id=>home_id,p_nik=>'0000000000000002',p_full_name=>'QA blocked');
 raise exception 'Owner guard failed';
 exception when insufficient_privilege then null; end;
 begin
 perform public.rpc_posyandu_fast_record_balita(unit_id,null,mem_id,'QA anak',current_date,'L','QA','01','01',10,80,'BERDIRI');
 raise exception 'Kader guard failed';
 exception when insufficient_privilege then null; end;
 reset role;
 for sig in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname in ('save_household_member','rpc_posyandu_fast_record_balita') loop
 if has_function_privilege('anon',sig,'execute') then raise exception 'Anon still allowed'; end if;
 end loop;
end $$;
rollback;
