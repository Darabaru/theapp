-- Run inside a transaction and roll it back.
do $$
declare
  owner_id uuid := gen_random_uuid();
  member_id uuid := gen_random_uuid();
  invitation uuid;
  note_id uuid;
  event_id uuid;
  post_id uuid;
begin
  insert into auth.users(id,email,email_confirmed_at) values
    (owner_id,owner_id::text||'@example.invalid',now()),
    (member_id,member_id::text||'@example.invalid',now());
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  perform public.save_household('0000000000007211','QA Retensi','0000000000007212','Alamat QA','01','01','QA','QA',null,'08000000021',null);
  invitation := public.invite_household_email(member_id::text||'@example.invalid');
  perform set_config('request.jwt.claim.sub',member_id::text,true);
  perform public.decide_household_request(invitation,true);
  note_id := (public.save_family_note(null,null,'Note anggota','','yellow',0,0,240,240,0,null,null)->>'id')::uuid;
  event_id := (public.save_family_event(null,null,'Acara anggota','','',now()+interval '1 day',now()+interval '1 day 1 hour',null)->>'id')::uuid;
  post_id := (public.save_family_post(null,null,'Kabar anggota',null)->>'id')::uuid;
  reset role;
  delete from auth.users where id=member_id;
  if not exists(select 1 from public.family_notes where id=note_id and created_by is null)
    or not exists(select 1 from public.family_events where id=event_id and created_by is null)
    or not exists(select 1 from public.family_posts where id=post_id and created_by is null) then
    raise exception 'Konten keluarga hilang saat akun pembuat dihapus';
  end if;
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',owner_id::text,true);
  if jsonb_array_length(public.get_family_space()->'notes')<>1
    or jsonb_array_length(public.list_family_posts())<>1 then
    raise exception 'Pemilik rumah tidak melihat konten yang ditinggalkan'; end if;
  perform public.delete_family_post(post_id);
  if jsonb_array_length(public.list_family_posts())<>0 then
    raise exception 'Kabar tanpa pembuat tidak bisa disembunyikan'; end if;
end $$;
