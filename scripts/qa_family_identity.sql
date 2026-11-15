begin;
do $$
declare owner_id uuid:=gen_random_uuid(); unit_id uuid; home_id uuid; result jsonb; raw_value text:='0000000000001289';
begin
 insert into auth.users(id,email,email_confirmed_at) values(owner_id,owner_id||'@example.invalid',now());
 select id into strict unit_id from public.posyandu_units limit 1;
 insert into public.account_roles(user_id,role_code) values(owner_id,'kader');
 insert into public.posyandu_kader_members(posyandu_id,user_id,full_name,email,phone,role,status)
 values(unit_id,owner_id,'QA',owner_id||'@example.invalid','08000000000','kader_posyandu','active');
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 result:=public.save_household(raw_value,'QA',raw_value,'Alamat QA','01','01','QA','QA',null,'08000000000',unit_id);
 home_id:=(result->>'household_id')::uuid;
 perform public.save_household_member(p_household_id=>home_id,p_nik=>raw_value,p_full_name=>'QA',p_relationship=>'anak',p_gender=>'L',p_birth_date=>date '2024-01-01');
 result:=public.get_my_household();
 if result#>>'{household,kk_number}' is distinct from raw_value or result#>>'{members,0,nik}' is distinct from raw_value then raise exception 'Owner read failed'; end if;
 result:=public.scan_posyandu_citizen_qr(raw_value,unit_id);
 if result#>>'{member,nik}' is distinct from '************1289' then raise exception 'Scan masking failed'; end if;
 reset role;
 if has_function_privilege('authenticated','private.family_open(bytea)','execute') or has_column_privilege('authenticated','public.household_members','nik_cipher','select') then raise exception 'Cipher access'; end if;
 reset role;
 if not exists(select from public.households where id=home_id and kk_number='************1289' and private.family_open(head_nik_cipher)=raw_value) then raise exception 'At-rest encryption failed'; end if;
end $$;
rollback;

