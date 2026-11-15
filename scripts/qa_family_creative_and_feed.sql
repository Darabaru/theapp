-- Run inside a transaction and roll it back. Synthetic users and media rows never persist.
do $$
declare
  owner_a uuid := gen_random_uuid();
  member_a uuid := gen_random_uuid();
  owner_b uuid := gen_random_uuid();
  home_a uuid;
  home_b uuid;
  invitation uuid;
  note_id uuid;
  post_id uuid;
  image_path text;
  post_image_path text;
  result jsonb;
  denied boolean;
begin
  insert into auth.users(id,email,email_confirmed_at) values
    (owner_a,owner_a::text||'@example.invalid',now()),
    (member_a,member_a::text||'@example.invalid',now()),
    (owner_b,owner_b::text||'@example.invalid',now());
  set local role authenticated;
  perform set_config('request.jwt.claim.sub',owner_a::text,true);
  home_a := (public.save_household('0000000000007111','QA Kreatif A','0000000000007112','Alamat QA A','01','01','QA','QA',null,'08000000011',null)->>'household_id')::uuid;
  invitation := public.invite_household_email(member_a::text||'@example.invalid');
  note_id := (public.save_family_note(null,null,'Pesan keluarga','Lihat gambarnya','yellow',0,0,240,240,0,null,null)->>'id')::uuid;
  post_id := (public.save_family_post(null,null,'Kabar dari rumah',null)->>'id')::uuid;
  image_path := home_a::text||'/notes/'||note_id::text||'/'||gen_random_uuid()::text||'.webp';
  post_image_path := home_a::text||'/posts/'||post_id::text||'/'||gen_random_uuid()::text||'.webp';

  if not public.family_media_access(image_path,'upload') or not public.family_media_access(post_image_path,'upload')
    or public.family_media_access(image_path,null) then raise exception 'Izin media pemilik salah'; end if;
  result := public.save_family_note_elements(note_id,1,
    '[{"kind":"title","text":"Pesan","x":20,"y":20,"width":500,"height":100,"rotation":0},
       {"kind":"ink","ink_data":[{"color":"#123456","width":3,"points":[[1,2],[3,4]]}],"x":0,"y":120,"width":800,"height":300,"rotation":0}]'::jsonb);
  if (result#>>'{note,content_revision}')::int<>2
    or jsonb_array_length(public.get_family_note_elements(note_id))<>2 then
    raise exception 'Elemen note tidak tersimpan'; end if;
  denied := false;
  begin
    perform public.save_family_note_elements(note_id,1,'[]'::jsonb);
  exception when serialization_failure then denied := true; end;
  if not denied then raise exception 'Suntingan elemen basi diterima'; end if;
  denied := false;
  begin
    perform public.save_family_note_elements(note_id,2,'[{"kind":"text","text":"Keluar","x":990,"y":0,"width":40,"height":100,"rotation":0}]'::jsonb);
  exception when invalid_parameter_value then denied := true; end;
  if not denied then raise exception 'Elemen di luar note diterima'; end if;
  denied := false;
  begin
    perform public.save_family_note_elements(note_id,2,
      '[{"kind":"ink","ink_data":[{"color":"#123456","width":3,"points":[[-1,2]]}],"x":0,"y":0,"width":800,"height":300,"rotation":0}]'::jsonb);
  exception when invalid_parameter_value then denied := true; end;
  if not denied then raise exception 'Titik coretan tidak valid diterima'; end if;

  -- Storage policies are exercised under the authenticated role.
  insert into storage.objects(bucket_id,name,metadata) values
    ('family-media',image_path,'{"mimetype":"image/webp"}'::jsonb),
    ('family-media',post_image_path,'{"mimetype":"image/webp"}'::jsonb);
  result := public.save_family_note_elements(note_id,2,
    jsonb_build_array(jsonb_build_object('kind','image','media_path',image_path,
      'x',0,'y',0,'width',700,'height',700,'rotation',0)));
  if jsonb_array_length(result->'elements')<>1 then raise exception 'Gambar note tidak tersimpan'; end if;
  result := public.save_family_post(post_id,1,'Kabar dengan gambar',post_image_path);
  if result->>'image_path' <> post_image_path then raise exception 'Gambar feed tidak tersimpan'; end if;
  if public.family_media_access(image_path,'delete') then
    raise exception 'Gambar note yang masih dipakai dapat dihapus'; end if;

  perform set_config('request.jwt.claim.sub',member_a::text,true);
  denied := false;
  begin perform public.list_family_posts(); exception when insufficient_privilege then denied:=true; end;
  if not denied then raise exception 'Undangan tertunda membaca feed'; end if;
  perform public.decide_household_request(invitation,true);
  if jsonb_array_length(public.list_family_posts())<>1
    or jsonb_array_length(public.get_family_note_elements(note_id))<>1
    or not public.family_media_access(image_path,'read')
    or public.family_media_access(post_image_path,'upload') then
    raise exception 'Izin anggota keluarga salah'; end if;
  denied := false;
  begin perform public.save_family_post(post_id,1,'Diubah anggota lain',null); exception when no_data_found then denied:=true; end;
  if not denied then raise exception 'Anggota lain mengubah feed pembuat'; end if;

  perform set_config('request.jwt.claim.sub',owner_b::text,true);
  home_b := (public.save_household('0000000000007121','QA Kreatif B','0000000000007122','Alamat QA B','02','02','QA','QA',null,'08000000012',null)->>'household_id')::uuid;
  if home_b=home_a or jsonb_array_length(public.list_family_posts())<>0
    or public.family_media_access(image_path,'read') then raise exception 'Feed atau media lintas keluarga bocor'; end if;
  denied := false;
  begin perform public.get_family_note_elements(note_id); exception when no_data_found then denied:=true; end;
  if not denied then raise exception 'Elemen note lintas keluarga terbaca'; end if;

  perform set_config('request.jwt.claim.sub',owner_a::text,true);
  perform public.delete_family_post(post_id);
  if jsonb_array_length(public.list_family_posts())<>0
    or public.family_media_access(post_image_path,'read')
    or not public.family_media_access(post_image_path,'delete') then
    raise exception 'Penghapusan feed tidak menutup media'; end if;
  reset role;
  if has_table_privilege('authenticated','public.family_posts','select')
    or has_table_privilege('authenticated','public.family_note_elements','insert')
    or has_function_privilege('anon','public.list_family_posts(integer,timestamptz)','execute') then
    raise exception 'Tabel kreatif terbuka langsung';
  end if;
end $$;
