-- QA sintetis. Jalankan seluruh berkas sebagai satu transaksi.
begin;
do $$
declare
 w uuid:=gen_random_uuid(); k uuid:=gen_random_uuid(); a uuid:=gen_random_uuid();
 j uuid:=gen_random_uuid(); uid uuid; unit uuid; c uuid; task uuid; token1 uuid; token2 uuid;
 h jsonb; member_result jsonb; template_ids text[]; template_key text; n integer:=0; notice text; result_id uuid;
begin
 foreach uid in array array[w,k,a,j] loop
   insert into auth.users(id,email,email_confirmed_at) values(uid,uid::text||'@example.invalid',now());
 end loop;
 insert into public.account_roles(user_id,role_code) values(k,'kader'),(a,'admin');
 select unit_id into strict unit from public.posyandu_form_settings where enabled group by unit_id order by count(*) desc limit 1;
 insert into public.posyandu_kader_members(posyandu_id,user_id,full_name,email,phone,role,status,approved_by_leader)
 values(unit,k,'Kader QA',k::text||'@example.invalid','080000000000','kader_posyandu','active',true);
 select array_agg(template_id) into template_ids from public.posyandu_form_settings where unit_id=unit and enabled;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',w::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',w,'aal','aal1')::text,true);
 select version into strict notice from public.active_privacy_notice();
 c:=public.submit_registration('Warga QA','adult',null,'+6280000000000','Alamat pengujian sementara','cipondoh-indah',notice);
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal2')::text,true);
 perform public.review_registration(c,'needs_correction','Perbaiki alamat kunjungan');
 perform set_config('request.jwt.claim.sub',w::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',w,'aal','aal1')::text,true);
 perform public.correct_registration(c,'Warga QA','adult',null,'+6280000000000','Alamat pengujian diperbaiki','cipondoh-indah',notice);
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal2')::text,true);
 task:=public.assign_kader_task(c,k,'visit',current_date);
 perform set_config('request.jwt.claim.sub',w::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',w,'aal','aal1')::text,true);
 select token into strict token1 from public.issue_case_qr_v2(c);
 select token into strict token2 from public.issue_case_qr_v2(c);
 perform set_config('request.jwt.claim.sub',k::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',k,'aal','aal2')::text,true);
 if exists(select from public.preview_case_qr(token1)) then raise exception 'Old QR visible'; end if;
 if not exists(select from public.preview_case_qr(token2) where task_id=task) then raise exception 'Missing preview'; end if;
 perform public.confirm_case_identity(token2,null,null,null,null,null);
 if exists(select from public.preview_case_qr(token2)) then raise exception 'Consumed QR visible'; end if;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',a,'aal','aal2')::text,true);
 if not exists(select from public.list_registrations() where id=c and status='assigned' and identity_confirmed_at is not null) then raise exception 'Perlu pemeriksaan akhir'; end if;
 perform public.review_registration(c,'verified','Konfirmasi pemeriksaan sintetis');
 perform set_config('request.jwt.claim.sub',w::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',w,'aal','aal1')::text,true);
 if not exists(select from public.list_registrations() where id=c and status='verified') then raise exception 'Status warga gagal'; end if;
 h:=public.save_household('0000000000000001','Kepala QA','0000000000000002','Jalan QA','01','02','Cipondoh Indah','Cipondoh',null,'080000000000',unit);
 member_result:=public.save_household_member(p_household_id=>(h->>'household_id')::uuid,p_nik=>'0000000000000003',p_full_name=>'Anggota QA',p_relationship=>'anak',p_gender=>'L',p_birth_date=>date '2024-01-01');
 if not coalesce((member_result->>'success')::boolean,false) then raise exception 'Anggota gagal'; end if;
 perform set_config('request.jwt.claim.sub',k::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',k,'aal','aal2')::text,true);
 foreach template_key in array template_ids loop
   insert into public.kader_form_submissions(unit_id,template_id,kader_user_id,responses,summary_text,followup_needed)
   values(unit,template_key,k,'{"qa":"uji penyimpanan"}','Uji sementara',false) returning id into strict result_id;
   if not exists(select from public.kader_form_submissions where id=result_id) then raise exception 'Arsip gagal'; end if;
   n:=n+1;
 end loop;
 reset role;
 update public.posyandu_form_settings set enabled=false where unit_id=unit and template_id=template_ids[1];
 set local role authenticated;
 begin
   insert into public.kader_form_submissions(unit_id,template_id,kader_user_id,responses,summary_text,followup_needed)
   values(unit,template_ids[1],k,'{}','Uji penutupan',false);
   raise exception 'Formulir tertutup masih dapat disimpan';
 exception when insufficient_privilege then
   if sqlerrm <> 'Formulir sedang ditutup.' then raise; end if;
 end;
 if n<>7 then raise exception 'Jumlah formulir %',n; end if;
end $$;
rollback;


