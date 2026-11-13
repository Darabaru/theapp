begin;
do $$
declare head uuid:=gen_random_uuid(); invited uuid:=gen_random_uuid(); applicant uuid:=gen_random_uuid();
 u uuid; h jsonb; req uuid;
begin
 foreach u in array array[head,invited,applicant] loop
 insert into auth.users(id,email,email_confirmed_at) values(u,u::text||'@example.invalid',now());
 end loop;
 set local role authenticated;
 perform set_config('request.jwt.claim.sub',head::text,true);
 h:=public.save_household('0000000000000091','QA keluarga','0000000000000092','Jalan QA','01','02','QA','QA',null,'080000000000',null);
 req:=public.invite_household_email(invited::text||'@example.invalid');
 perform set_config('request.jwt.claim.sub',invited::text,true);
 if (public.get_my_household()->>'has_household')::boolean then raise exception 'Akses sebelum persetujuan'; end if;
 perform public.decide_household_request(req,false);
 if not exists(select from public.family_requests() where id=req and status='declined') then raise exception 'Tolak gagal'; end if;
 perform set_config('request.jwt.claim.sub',head::text,true);
 req:=public.invite_household_email(invited::text||'@example.invalid');
 perform set_config('request.jwt.claim.sub',invited::text,true);
 perform public.decide_household_request(req,true);
 if public.get_my_household()->'household'->>'id' is distinct from h->>'household_id' then raise exception 'Undangan gagal'; end if;
 perform set_config('request.jwt.claim.sub',applicant::text,true);
 perform public.join_household_by_code(h->>'household_code');
 if (public.get_my_household()->>'has_household')::boolean then raise exception 'Kode langsung aktif'; end if;
 perform set_config('request.jwt.claim.sub',head::text,true);
 select id into strict req from public.family_requests() where can_decide and kind='code';
 perform public.decide_household_request(req,false);
 perform set_config('request.jwt.claim.sub',applicant::text,true);
 perform public.join_household_by_code(h->>'household_code');
 perform set_config('request.jwt.claim.sub',head::text,true);
 select id into strict req from public.family_requests() where can_decide and kind='code';
 perform public.decide_household_request(req,true);
 perform set_config('request.jwt.claim.sub',applicant::text,true);
 if public.get_my_household()->'household'->>'id' is distinct from h->>'household_id' then raise exception 'Persetujuan kode gagal'; end if;
end $$;
rollback;
