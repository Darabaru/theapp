-- Ruang Keluarga phases B/C: positioned note elements, private images, private family feed.
-- These APIs do not enable public social sharing or food ordering.

create table public.family_note_elements (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.family_notes(id) on delete cascade,
  kind text not null check (kind in ('title','text','image','ink')),
  x integer not null,
  y integer not null,
  width integer not null,
  height integer not null,
  rotation integer not null default 0,
  layer integer not null,
  text_content text,
  media_path text,
  ink_data jsonb,
  created_at timestamptz not null default now(),
  unique(note_id,layer),
  constraint family_element_layout_check check (x >= 0 and y >= 0 and width between 20 and 1000
    and height between 20 and 1000 and x + width <= 1000 and y + height <= 1000
    and rotation between -45 and 45 and layer between 0 and 24 and (kind <> 'image' or width = height)),
  constraint family_element_content_check check (
    (kind in ('title','text') and text_content is not null and char_length(btrim(text_content)) > 0
      and char_length(text_content) <= case when kind='title' then 120 else 2000 end
      and media_path is null and ink_data is null)
    or (kind='image' and text_content is null and media_path is not null and ink_data is null)
    or (kind='ink' and text_content is null and media_path is null and ink_data is not null
      and jsonb_typeof(ink_data)='array' and octet_length(ink_data::text) <= 100000)
  )
);
create index family_note_elements_note_idx on public.family_note_elements(note_id,layer);

create table public.family_posts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  image_path text,
  revision integer not null default 1 check (revision > 0),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index family_posts_feed_idx on public.family_posts(household_id,created_at desc,id desc) where deleted_at is null;

alter table public.family_note_elements enable row level security;
alter table public.family_posts enable row level security;
revoke all on public.family_note_elements, public.family_posts from public, anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('family-media','family-media',false,5242880,array['image/jpeg','image/png','image/webp']);

-- Used by Storage RLS. It returns only whether the caller may access a path, never object data.
create function public.family_media_access(p_name text, p_action text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  v_home uuid := private.family_space_household_id();
  v_note_id uuid;
  v_post_id uuid;
begin
  if v_home is null or p_name is null or p_action is null or p_action not in ('read','upload','delete')
    or split_part(p_name,'/',1) <> v_home::text
    or split_part(p_name,'/',5) <> ''
    or split_part(p_name,'/',4) !~ '^[0-9a-f-]{36}[.](jpg|jpeg|png|webp)$'
    or split_part(p_name,'/',3) !~ '^[0-9a-f-]{36}$' then return false; end if;
  if split_part(p_name,'/',2) = 'notes' then
    v_note_id := split_part(p_name,'/',3)::uuid;
    if not exists(select 1 from public.family_notes n where n.id=v_note_id and n.household_id=v_home)
    then return false; end if;
    if p_action = 'delete' and exists(select 1 from public.family_note_elements e where e.note_id=v_note_id and e.media_path=p_name)
    then return false; end if;
    return true;
  elsif split_part(p_name,'/',2) = 'posts' then
    v_post_id := split_part(p_name,'/',3)::uuid;
    if p_action = 'read' then
      return exists(select 1 from public.family_posts p where p.id=v_post_id and p.household_id=v_home and p.deleted_at is null);
    elsif p_action = 'upload' then
      return exists(select 1 from public.family_posts p where p.id=v_post_id and p.household_id=v_home
        and p.created_by=auth.uid() and p.deleted_at is null);
    else
      return exists(select 1 from public.family_posts p where p.id=v_post_id and p.household_id=v_home
        and p.created_by=auth.uid() and (p.deleted_at is not null or p.image_path is distinct from p_name));
    end if;
  end if;
  return false;
exception when invalid_text_representation then return false;
end $$;
revoke all on function public.family_media_access(text,text) from public,anon;
grant execute on function public.family_media_access(text,text) to authenticated;

create policy "Family reads private media" on storage.objects for select to authenticated
  using (bucket_id='family-media' and public.family_media_access(name,'read'));
create policy "Family uploads private media" on storage.objects for insert to authenticated
  with check (bucket_id='family-media' and public.family_media_access(name,'upload'));
create policy "Family removes unused private media" on storage.objects for delete to authenticated
  using (bucket_id='family-media' and public.family_media_access(name,'delete'));

create function public.get_family_note_elements(p_note_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_home uuid := private.family_space_household_id(); v_result jsonb;
begin
  if v_home is null then raise exception 'Akses keluarga ditolak' using errcode='42501'; end if;
  if not exists(select 1 from public.family_notes where id=p_note_id and household_id=v_home) then
    raise exception 'Note tidak ditemukan' using errcode='P0002';
  end if;
  select coalesce(jsonb_agg(to_jsonb(e) order by e.layer), '[]'::jsonb) into v_result
    from public.family_note_elements e where e.note_id=p_note_id;
  return v_result;
end $$;

create function public.save_family_note_elements(p_note_id uuid, p_expected_revision integer, p_elements jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_home uuid := private.family_space_household_id();
  v_note public.family_notes%rowtype;
  v_element jsonb;
  v_kind text;
  v_text text;
  v_path text;
  v_ink jsonb;
  v_x integer;
  v_y integer;
  v_width integer;
  v_height integer;
  v_rotation integer;
  v_layer integer := 0;
  v_images integer := 0;
  v_titles integer := 0;
  v_stroke jsonb;
  v_point jsonb;
  v_points integer := 0;
begin
  if v_home is null then raise exception 'Akses keluarga ditolak' using errcode='42501'; end if;
  if p_note_id is null or p_expected_revision is null or p_expected_revision < 1
    or p_elements is null or jsonb_typeof(p_elements) <> 'array' then
    raise exception 'Elemen note tidak valid' using errcode='22023';
  end if;
  if jsonb_array_length(p_elements) > 25 or octet_length(p_elements::text) > 150000 then
    raise exception 'Elemen note terlalu banyak' using errcode='54000';
  end if;
  select * into v_note from public.family_notes where id=p_note_id and household_id=v_home
    and archived_at is null and (expires_at is null or expires_at > now()) for update;
  if not found then raise exception 'Note tidak ditemukan' using errcode='P0002'; end if;
  if v_note.content_revision <> p_expected_revision then
    raise exception 'Note sudah diubah anggota lain. Muat versi terbaru.' using errcode='40001';
  end if;
  -- Validate every element before replacing the current composition.
  for v_element in select value from jsonb_array_elements(p_elements) loop
    if jsonb_typeof(v_element) <> 'object' then raise exception 'Elemen note tidak valid' using errcode='22023'; end if;
    v_kind := v_element->>'kind';
    v_text := v_element->>'text';
    v_path := v_element->>'media_path';
    v_ink := v_element->'ink_data';
    if (v_element->>'x') !~ '^[0-9]{1,4}$' or (v_element->>'y') !~ '^[0-9]{1,4}$'
      or (v_element->>'width') !~ '^[0-9]{1,4}$' or (v_element->>'height') !~ '^[0-9]{1,4}$'
      or (v_element->>'rotation') !~ '^[-]?[0-9]{1,2}$' then
      raise exception 'Posisi elemen note tidak valid' using errcode='22023';
    end if;
    v_x := (v_element->>'x')::integer;
    v_y := (v_element->>'y')::integer;
    v_width := (v_element->>'width')::integer;
    v_height := (v_element->>'height')::integer;
    v_rotation := (v_element->>'rotation')::integer;
    if v_x < 0 or v_y < 0 or v_width not between 20 and 1000 or v_height not between 20 and 1000
      or v_x+v_width > 1000 or v_y+v_height > 1000 or v_rotation not between -45 and 45 then
      raise exception 'Posisi elemen note tidak valid' using errcode='22023';
    end if;
    if v_kind in ('title','text') then
      if v_kind='title' then
        v_titles := v_titles+1;
        if v_titles>1 then raise exception 'Hanya satu judul per note' using errcode='22023'; end if;
      end if;
      if v_text is null or length(btrim(v_text))=0
        or (v_kind='title' and char_length(v_text)>120)
        or (v_kind='text' and char_length(v_text)>2000)
        or v_path is not null or v_ink is not null then raise exception 'Teks note tidak valid' using errcode='22023'; end if;
    elsif v_kind='image' then
      v_images := v_images+1;
      if v_images>1 or v_width<>v_height or v_text is not null or v_ink is not null
        or v_path is null or not public.family_media_access(v_path,'read')
        or split_part(v_path,'/',2)<>'notes' or split_part(v_path,'/',3)<>p_note_id::text
        or not exists(select 1 from storage.objects where bucket_id='family-media' and name=v_path) then
        raise exception 'Gambar note tidak valid' using errcode='22023'; end if;
    elsif v_kind='ink' then
      if v_text is not null or v_path is not null or v_ink is null or jsonb_typeof(v_ink)<>'array'
        or jsonb_array_length(v_ink)>100 or octet_length(v_ink::text)>100000 then
        raise exception 'Coretan note tidak valid' using errcode='22023'; end if;
      for v_stroke in select value from jsonb_array_elements(v_ink) loop
        if jsonb_typeof(v_stroke) is distinct from 'object'
          or v_stroke->>'color' is null or v_stroke->>'width' is null
          or (v_stroke->>'color') !~ '^#[0-9a-fA-F]{6}$'
          or (v_stroke->>'width') !~ '^[0-9]{1,2}$'
          or (v_stroke->>'width')::integer not between 1 and 20
          or jsonb_typeof(v_stroke->'points') is distinct from 'array'
          or jsonb_array_length(v_stroke->'points') not between 1 and 1000 then
          raise exception 'Garis coretan tidak valid' using errcode='22023'; end if;
        for v_point in select value from jsonb_array_elements(v_stroke->'points') loop
          v_points := v_points+1;
          if v_points>2500 or jsonb_typeof(v_point) is distinct from 'array'
            or jsonb_array_length(v_point)<>2
            or jsonb_typeof(v_point->0) is distinct from 'number'
            or jsonb_typeof(v_point->1) is distinct from 'number'
            or (v_point->>0)::numeric not between 0 and 1000
            or (v_point->>1)::numeric not between 0 and 1000 then
            raise exception 'Titik coretan tidak valid' using errcode='22023'; end if;
        end loop;
      end loop;
    else raise exception 'Jenis elemen note tidak valid' using errcode='22023'; end if;
  end loop;
  delete from public.family_note_elements where note_id=p_note_id;
  for v_element in select value from jsonb_array_elements(p_elements) loop
    insert into public.family_note_elements(note_id,kind,x,y,width,height,rotation,layer,text_content,media_path,ink_data)
    values(p_note_id,v_element->>'kind',(v_element->>'x')::integer,(v_element->>'y')::integer,
      (v_element->>'width')::integer,(v_element->>'height')::integer,(v_element->>'rotation')::integer,
      v_layer,v_element->>'text',v_element->>'media_path',v_element->'ink_data');
    v_layer := v_layer+1;
  end loop;
  update public.family_notes set content_revision=content_revision+1,updated_at=now()
    where id=p_note_id returning * into v_note;
  return jsonb_build_object('note',to_jsonb(v_note),'elements',public.get_family_note_elements(p_note_id));
end $$;

create function public.list_family_posts(p_limit integer default 30, p_before timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_home uuid := private.family_space_household_id(); v_result jsonb;
begin
  if v_home is null then raise exception 'Akses keluarga ditolak' using errcode='42501'; end if;
  if p_limit is null or p_limit not between 1 and 50 then raise exception 'Batas feed tidak valid' using errcode='22023'; end if;
  select coalesce(jsonb_agg(to_jsonb(p) order by p.created_at desc,p.id desc),'[]'::jsonb) into v_result
  from (select * from public.family_posts where household_id=v_home and deleted_at is null
      and (p_before is null or created_at < p_before)
      order by created_at desc,id desc limit p_limit) p;
  return v_result;
end $$;

create function public.save_family_post(p_id uuid,p_expected_revision integer,p_body text,p_image_path text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_home uuid := private.family_space_household_id(); v_post public.family_posts%rowtype; v_image_path text;
begin
  if v_home is null then raise exception 'Akses keluarga ditolak' using errcode='42501'; end if;
  if p_body is null or char_length(btrim(p_body)) not between 1 and 2000 then
    raise exception 'Kabar keluarga tidak valid' using errcode='22023'; end if;
  if p_id is null then
    if p_expected_revision is not null or p_image_path is not null then
      raise exception 'Kabar baru belum dapat memuat gambar' using errcode='22023'; end if;
    perform 1 from public.households where id=v_home for update;
    if (select count(*) from public.family_posts where household_id=v_home and deleted_at is null) >= 1000 then
      raise exception 'Batas kabar keluarga tercapai' using errcode='54000'; end if;
    insert into public.family_posts(household_id,created_by,body) values(v_home,auth.uid(),btrim(p_body)) returning * into v_post;
  else
    if p_expected_revision is null or p_expected_revision<1 then raise exception 'Revisi kabar wajib diisi' using errcode='22023'; end if;
    select * into v_post from public.family_posts where id=p_id and household_id=v_home and created_by=auth.uid()
      and deleted_at is null for update;
    if not found then raise exception 'Kabar tidak ditemukan' using errcode='P0002'; end if;
    if v_post.revision<>p_expected_revision then raise exception 'Kabar sudah diubah. Muat versi terbaru.' using errcode='40001'; end if;
    if p_image_path is not null and p_image_path<>'' and (split_part(p_image_path,'/',2)<>'posts'
      or split_part(p_image_path,'/',3)<>p_id::text
      or not public.family_media_access(p_image_path,'read')
      or not exists(select 1 from storage.objects where bucket_id='family-media' and name=p_image_path)) then
      raise exception 'Gambar kabar tidak valid' using errcode='22023'; end if;
    v_image_path := case when p_image_path is null then v_post.image_path
      when p_image_path='' then null else p_image_path end;
    update public.family_posts set body=btrim(p_body),image_path=v_image_path,revision=revision+1,updated_at=now()
      where id=p_id returning * into v_post;
  end if;
  return to_jsonb(v_post);
end $$;

create function public.delete_family_post(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_home uuid := private.family_space_household_id();
begin
  if v_home is null then raise exception 'Akses keluarga ditolak' using errcode='42501'; end if;
  update public.family_posts set deleted_at=coalesce(deleted_at,now()),updated_at=now()
    where id=p_id and household_id=v_home and created_by=auth.uid();
  if not found then raise exception 'Kabar tidak ditemukan' using errcode='P0002'; end if;
end $$;

revoke all on function public.get_family_note_elements(uuid),public.save_family_note_elements(uuid,integer,jsonb),
  public.list_family_posts(integer,timestamptz),public.save_family_post(uuid,integer,text,text),
  public.delete_family_post(uuid) from public,anon;
grant execute on function public.get_family_note_elements(uuid),public.save_family_note_elements(uuid,integer,jsonb),
  public.list_family_posts(integer,timestamptz),public.save_family_post(uuid,integer,text,text),
  public.delete_family_post(uuid) to authenticated;
