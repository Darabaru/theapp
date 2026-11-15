-- Run inside a transaction and roll it back. Synthetic auth users never persist.
do $$
declare
  owner_a uuid := gen_random_uuid();
  member_a uuid := gen_random_uuid();
  owner_b uuid := gen_random_uuid();
  home_a uuid;
  home_b uuid;
  invite_id uuid;
  note_id uuid;
  event_id uuid;
  note jsonb;
  event_row jsonb;
  denied boolean;
begin
  insert into auth.users(id,email,email_confirmed_at) values
    (owner_a,owner_a::text||'@example.invalid',now()),
    (member_a,member_a::text||'@example.invalid',now()),
    (owner_b,owner_b::text||'@example.invalid',now());

  set local role authenticated;
  perform set_config('request.jwt.claim.sub',owner_a::text,true);
  home_a := (public.save_household('0000000000007011','QA Keluarga A','0000000000007012','Alamat QA A','01','01','QA','QA',null,'08000000001',null)->>'household_id')::uuid;
  invite_id := public.invite_household_email(member_a::text||'@example.invalid');
  note := public.save_family_note(null,null,'Titip belanja','Susu dan telur','yellow',10,20,240,240,-2,3,null);
  note_id := (note->>'id')::uuid;
  if (note->>'household_id')::uuid <> home_a or (note->>'content_revision')::int <> 1 then
    raise exception 'Pembuatan note salah';
  end if;
  event_row := public.save_family_event(null,null,'Makan keluarga','','Rumah',now()+interval '1 day',now()+interval '1 day 2 hours',30);
  event_id := (event_row->>'id')::uuid;

  perform set_config('request.jwt.claim.sub',member_a::text,true);
  denied := false;
  begin perform public.get_family_space(); exception when insufficient_privilege then denied := true; end;
  if not denied then raise exception 'Undangan tertunda dapat membaca keluarga'; end if;
  perform public.decide_household_request(invite_id,true);
  if public.get_family_space()->>'household_id' <> home_a::text then raise exception 'Anggota tidak melihat papan bersama'; end if;
  if public.get_family_space()#>>'{features,0,status}' <> 'locked' then raise exception 'Makan Bareng harus terkunci'; end if;
  note := public.move_family_note(note_id,80,90,260,280,3,7);
  if (note->>'x')::int <> 80 or (note->>'layer')::int <> 7 then raise exception 'Anggota tidak dapat memindah note'; end if;
  note := public.save_family_note(note_id,1,'Titip belanja','Susu, telur, roti','mint',10,20,240,240,-2,7,null);
  if (note->>'content_revision')::int <> 2 or (note->>'x')::int <> 80 then
    raise exception 'Suntingan konten merusak posisi bersama';
  end if;
  denied := false;
  begin
    perform public.save_family_note(note_id,1,'Versi lama','Tidak boleh menimpa','mint',80,90,260,280,3,7,null);
  exception when serialization_failure then denied := true; end;
  if not denied then raise exception 'Suntingan basi menimpa note'; end if;
  denied := false;
  begin
    perform public.save_family_note(null,null,'Masa lalu','','yellow',0,0,240,240,0,null,now()-interval '1 day');
  exception when invalid_parameter_value then denied := true; end;
  if not denied then raise exception 'Masa tampil lampau diterima'; end if;
  if jsonb_array_length(public.list_family_events(now(),now()+interval '2 days')) <> 1 then raise exception 'Kalender bersama tidak terbaca'; end if;
  event_row := public.save_family_event(event_id,1,'Makan malam','','Rumah',now()+interval '1 day',now()+interval '1 day 2 hours',30);
  if (event_row->>'revision')::int <> 2 then raise exception 'Revisi kalender tidak bertambah'; end if;
  perform public.set_family_note_archived(note_id,true);
  if jsonb_array_length(public.get_family_space()->'notes') <> 0 then raise exception 'Note arsip masih aktif'; end if;
  if jsonb_array_length(public.list_family_notes(true,50,null)) <> 1 then raise exception 'Arsip note tidak terbaca'; end if;
  perform public.set_family_note_archived(note_id,false);
  if jsonb_array_length(public.get_family_space()->'notes') <> 1 then raise exception 'Pemulihan note gagal'; end if;

  perform set_config('request.jwt.claim.sub',owner_b::text,true);
  home_b := (public.save_household('0000000000007021','QA Keluarga B','0000000000007022','Alamat QA B','02','02','QA','QA',null,'08000000002',null)->>'household_id')::uuid;
  if public.get_family_space()->>'household_id' <> home_b::text
     or jsonb_array_length(public.get_family_space()->'notes') <> 0 then
    raise exception 'Isolasi papan antar keluarga gagal';
  end if;
  denied := false;
  begin perform public.move_family_note(note_id,10,10,240,240,0,0); exception when no_data_found then denied := true; end;
  if not denied then raise exception 'Keluarga lain memindah note'; end if;
  denied := false;
  begin perform public.cancel_family_event(event_id); exception when no_data_found then denied := true; end;
  if not denied then raise exception 'Keluarga lain membatalkan kegiatan'; end if;

  reset role;
  if has_table_privilege('authenticated','public.family_notes','select')
    or has_table_privilege('authenticated','public.family_events','insert')
    or has_function_privilege('anon','public.get_family_space()','execute') then
    raise exception 'Akses tabel atau RPC publik terlalu luas';
  end if;
end $$;
