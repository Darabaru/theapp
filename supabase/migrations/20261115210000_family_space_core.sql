-- Ruang Keluarga phase A: one shared note board and calendar per existing household.
-- Forward-only. To revert, ship a new migration that revokes RPCs before dropping tables.

create table public.family_notes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  title text not null default '',
  body text not null default '',
  color text not null default 'yellow' check (color in ('yellow','mint','pink','blue','lavender','orange')),
  x integer not null default 0,
  y integer not null default 0,
  width integer not null default 240,
  height integer not null default 240,
  rotation integer not null default 0,
  layer integer not null default 0,
  content_revision integer not null default 1,
  expires_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint family_note_text_check check (char_length(title) <= 120 and char_length(body) <= 2000 and (length(btrim(title)) > 0 or length(btrim(body)) > 0)),
  constraint family_note_layout_check check (x >= 0 and y >= 0 and width between 160 and 600 and height between 160 and 800 and x + width <= 4000 and y + height <= 4000 and rotation between -8 and 8 and layer between 0 and 1000000),
  constraint family_note_revision_check check (content_revision > 0)
);

create index family_notes_board_idx on public.family_notes(household_id, layer, created_at);
create index family_notes_archive_idx on public.family_notes(household_id, archived_at, expires_at, updated_at desc);

create table public.family_events (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  details text not null default '' check (char_length(details) <= 2000),
  location text not null default '' check (char_length(location) <= 240),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reminder_minutes integer check (reminder_minutes in (0, 10, 30, 60, 1440)),
  revision integer not null default 1 check (revision > 0),
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint family_event_time_check check (ends_at > starts_at and ends_at <= starts_at + interval '30 days')
);

create index family_events_range_idx on public.family_events(household_id, starts_at) where cancelled_at is null;

create table public.family_feature_catalog (
  code text primary key,
  title text not null,
  description text not null,
  status text not null check (status in ('locked', 'enabled')),
  updated_at timestamptz not null default now()
);

insert into public.family_feature_catalog(code,title,description,status) values
  ('makan_bareng','Makan Bareng','Usulkan menu dan pilih bersama keluarga. Hadir di tahap berikutnya.','locked');

alter table public.family_notes enable row level security;
alter table public.family_events enable row level security;
alter table public.family_feature_catalog enable row level security;
revoke all on public.family_notes, public.family_events, public.family_feature_catalog from public, anon, authenticated;

create function private.family_space_household_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select h.id from public.households h
  where auth.uid() is not null and h.status <> 'archived'
    and (h.primary_owner_user_id = auth.uid()
      or exists (select 1 from public.household_accounts a where a.household_id = h.id and a.user_id = auth.uid())
      or exists (select 1 from public.household_members m where m.household_id = h.id and m.user_id = auth.uid()))
  order by h.created_at, h.id limit 1
$$;
revoke all on function private.family_space_household_id() from public, anon, authenticated;

create function public.get_family_space()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_household uuid := private.family_space_household_id();
  v_notes jsonb;
  v_events jsonb;
begin
  if v_household is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(n) order by n.layer, n.created_at), '[]'::jsonb)
    into v_notes from public.family_notes n
   where n.household_id = v_household and n.archived_at is null
     and (n.expires_at is null or n.expires_at > now());
  select coalesce(jsonb_agg(to_jsonb(e) order by e.starts_at), '[]'::jsonb)
    into v_events from public.family_events e
   where e.household_id = v_household and e.cancelled_at is null
     and e.starts_at >= now() - interval '1 day'
     and e.starts_at < now() + interval '90 days';
  return jsonb_build_object(
    'household_id', v_household,
    'board', jsonb_build_object('width', 4000, 'height', 4000),
    'notes', v_notes,
    'events', v_events,
    'features', (select coalesce(jsonb_agg(to_jsonb(f) order by f.code), '[]'::jsonb) from public.family_feature_catalog f)
  );
end $$;

create function public.list_family_notes(p_archived boolean default false, p_limit integer default 50, p_before timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_household uuid := private.family_space_household_id(); v_result jsonb;
begin
  if v_household is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  if p_archived is null or p_limit is null or p_limit not between 1 and 100 then
    raise exception 'Parameter daftar note tidak valid' using errcode = '22023';
  end if;
  select coalesce(jsonb_agg(to_jsonb(n) order by n.updated_at desc, n.id desc), '[]'::jsonb) into v_result
  from (select * from public.family_notes
        where household_id = v_household
          and ((archived_at is not null or (expires_at is not null and expires_at <= now())) = p_archived)
          and (p_before is null or updated_at < p_before)
        order by updated_at desc, id desc limit p_limit) n;
  return v_result;
end $$;

create function public.save_family_note(
  p_id uuid, p_expected_revision integer, p_title text, p_body text, p_color text,
  p_x integer, p_y integer, p_width integer, p_height integer, p_rotation integer,
  p_days integer, p_until timestamptz
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_household uuid := private.family_space_household_id();
  v_note public.family_notes%rowtype;
  v_expires timestamptz;
begin
  if v_household is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  if p_title is null or p_body is null or p_color is null or p_x is null or p_y is null
    or p_width is null or p_height is null or p_rotation is null
    or (length(btrim(p_title)) = 0 and length(btrim(p_body)) = 0)
    or char_length(p_title) > 120 or char_length(p_body) > 2000
    or p_color not in ('yellow','mint','pink','blue','lavender','orange')
    or p_x < 0 or p_y < 0 or p_width not between 160 and 600 or p_height not between 160 and 800
    or p_x + p_width > 4000 or p_y + p_height > 4000 or p_rotation not between -8 and 8
    or (p_days is not null and p_until is not null)
    or (p_days is not null and p_days not in (1,3,7,30))
    or (p_until is not null and (p_until <= now() or p_until > now() + interval '5 years')) then
    raise exception 'Isi atau pengaturan note tidak valid' using errcode = '22023';
  end if;
  v_expires := case when p_days is not null then now() + make_interval(days => p_days) else p_until end;
  if p_id is null then
    if p_expected_revision is not null then raise exception 'Revisi note baru harus kosong' using errcode = '22023'; end if;
    perform 1 from public.households where id = v_household for update;
    if (select count(*) from public.family_notes where household_id = v_household) >= 500
      or (select count(*) from public.family_notes where household_id = v_household and archived_at is null and (expires_at is null or expires_at > now())) >= 200 then
      raise exception 'Batas note keluarga tercapai' using errcode = '54000';
    end if;
    insert into public.family_notes(household_id,created_by,title,body,color,x,y,width,height,rotation,layer,expires_at)
    values(v_household,auth.uid(),btrim(p_title),p_body,p_color,p_x,p_y,p_width,p_height,p_rotation,
      least(coalesce((select max(layer)+1 from public.family_notes where household_id=v_household),0),1000000),v_expires)
    returning * into v_note;
  else
    if p_expected_revision is null or p_expected_revision < 1 then raise exception 'Revisi note wajib diisi' using errcode = '22023'; end if;
    -- Layout is saved separately so an editor with old coordinates cannot undo another member's drag.
    update public.family_notes set title=btrim(p_title),body=p_body,color=p_color,expires_at=v_expires,
      content_revision=content_revision+1,updated_at=now()
    where id=p_id and household_id=v_household and archived_at is null
      and content_revision=p_expected_revision
    returning * into v_note;
    if not found then
      if exists(select 1 from public.family_notes where id=p_id and household_id=v_household and archived_at is null)
      then raise exception 'Note sudah diubah anggota lain. Muat versi terbaru.' using errcode = '40001'; end if;
      raise exception 'Note tidak ditemukan' using errcode = 'P0002';
    end if;
  end if;
  return to_jsonb(v_note);
end $$;

create function public.move_family_note(
  p_id uuid, p_x integer, p_y integer, p_width integer, p_height integer,
  p_rotation integer, p_layer integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_household uuid := private.family_space_household_id(); v_note public.family_notes%rowtype;
begin
  if v_household is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  if p_id is null or p_x is null or p_y is null or p_width is null or p_height is null
    or p_rotation is null or p_layer is null or p_x < 0 or p_y < 0
    or p_width not between 160 and 600 or p_height not between 160 and 800
    or p_x + p_width > 4000 or p_y + p_height > 4000
    or p_rotation not between -8 and 8 or p_layer not between 0 and 1000000 then
    raise exception 'Posisi note tidak valid' using errcode = '22023';
  end if;
  update public.family_notes set x=p_x,y=p_y,width=p_width,height=p_height,
    rotation=p_rotation,layer=p_layer,updated_at=now()
  where id=p_id and household_id=v_household and archived_at is null
    and (expires_at is null or expires_at > now()) returning * into v_note;
  if not found then raise exception 'Note aktif tidak ditemukan' using errcode = 'P0002'; end if;
  return to_jsonb(v_note);
end $$;

create function public.set_family_note_archived(p_id uuid, p_archived boolean, p_days integer default null, p_until timestamptz default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_household uuid := private.family_space_household_id(); v_note public.family_notes%rowtype; v_expires timestamptz;
begin
  if v_household is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  if p_id is null or p_archived is null or (p_days is not null and p_until is not null)
    or (p_days is not null and p_days not in (1,3,7,30))
    or (p_until is not null and (p_until <= now() or p_until > now() + interval '5 years')) then
    raise exception 'Pengaturan arsip tidak valid' using errcode = '22023';
  end if;
  select * into v_note from public.family_notes where id=p_id and household_id=v_household for update;
  if not found then raise exception 'Note tidak ditemukan' using errcode = 'P0002'; end if;
  if p_archived then
    update public.family_notes set archived_at=coalesce(archived_at,now()),updated_at=now() where id=p_id returning * into v_note;
  else
    perform 1 from public.households where id=v_household for update;
    if (v_note.archived_at is not null or (v_note.expires_at is not null and v_note.expires_at <= now()))
      and (select count(*) from public.family_notes where household_id=v_household and archived_at is null
        and (expires_at is null or expires_at > now())) >= 200 then
      raise exception 'Batas note aktif keluarga tercapai' using errcode = '54000';
    end if;
    v_expires := case when p_days is not null then now()+make_interval(days=>p_days)
      when p_until is not null then p_until else v_note.expires_at end;
    if v_expires is not null and v_expires <= now() then
      raise exception 'Pilih masa tampil baru untuk memulihkan note' using errcode = '22023';
    end if;
    update public.family_notes set archived_at=null,expires_at=v_expires,updated_at=now()
      where id=p_id returning * into v_note;
  end if;
  return to_jsonb(v_note);
end $$;

create function public.list_family_events(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_household uuid := private.family_space_household_id(); v_result jsonb;
begin
  if v_household is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  if p_from is null or p_to is null or p_to <= p_from or p_to > p_from + interval '366 days' then
    raise exception 'Rentang kalender tidak valid' using errcode = '22023';
  end if;
  select coalesce(jsonb_agg(to_jsonb(e) order by e.starts_at,e.id), '[]'::jsonb) into v_result
    from public.family_events e where e.household_id=v_household and e.cancelled_at is null
      and e.starts_at < p_to and e.ends_at > p_from;
  return v_result;
end $$;

create function public.save_family_event(
  p_id uuid, p_expected_revision integer, p_title text, p_details text, p_location text,
  p_starts_at timestamptz, p_ends_at timestamptz, p_reminder_minutes integer
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_household uuid := private.family_space_household_id(); v_event public.family_events%rowtype;
begin
  if v_household is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  if p_title is null or p_details is null or p_location is null or p_starts_at is null or p_ends_at is null
    or char_length(btrim(p_title)) not between 1 and 120 or char_length(p_details)>2000 or char_length(p_location)>240
    or p_ends_at<=p_starts_at or p_ends_at>p_starts_at+interval '30 days'
    or (p_reminder_minutes is not null and p_reminder_minutes not in (0,10,30,60,1440)) then
    raise exception 'Kegiatan keluarga tidak valid' using errcode = '22023';
  end if;
  if p_id is null then
    if p_expected_revision is not null then raise exception 'Revisi kegiatan baru harus kosong' using errcode = '22023'; end if;
    perform 1 from public.households where id=v_household for update;
    if (select count(*) from public.family_events where household_id=v_household and cancelled_at is null) >= 500 then
      raise exception 'Batas kegiatan keluarga tercapai' using errcode = '54000';
    end if;
    insert into public.family_events(household_id,created_by,title,details,location,starts_at,ends_at,reminder_minutes)
    values(v_household,auth.uid(),btrim(p_title),p_details,p_location,p_starts_at,p_ends_at,p_reminder_minutes)
    returning * into v_event;
  else
    if p_expected_revision is null or p_expected_revision < 1 then raise exception 'Revisi kegiatan wajib diisi' using errcode = '22023'; end if;
    update public.family_events set title=btrim(p_title),details=p_details,location=p_location,
      starts_at=p_starts_at,ends_at=p_ends_at,reminder_minutes=p_reminder_minutes,
      revision=revision+1,updated_at=now()
      where id=p_id and household_id=v_household and cancelled_at is null and revision=p_expected_revision
      returning * into v_event;
    if not found then
      if exists(select 1 from public.family_events where id=p_id and household_id=v_household and cancelled_at is null)
      then raise exception 'Kegiatan sudah diubah anggota lain. Muat versi terbaru.' using errcode = '40001'; end if;
      raise exception 'Kegiatan tidak ditemukan' using errcode = 'P0002';
    end if;
  end if;
  return to_jsonb(v_event);
end $$;

create function public.cancel_family_event(p_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_household uuid := private.family_space_household_id(); v_event public.family_events%rowtype;
begin
  if v_household is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  update public.family_events set cancelled_at=coalesce(cancelled_at,now()),updated_at=now()
    where id=p_id and household_id=v_household returning * into v_event;
  if not found then raise exception 'Kegiatan tidak ditemukan' using errcode = 'P0002'; end if;
  return to_jsonb(v_event);
end $$;

revoke all on function public.get_family_space(), public.list_family_notes(boolean,integer,timestamptz),
  public.save_family_note(uuid,integer,text,text,text,integer,integer,integer,integer,integer,integer,timestamptz),
  public.move_family_note(uuid,integer,integer,integer,integer,integer,integer),
  public.set_family_note_archived(uuid,boolean,integer,timestamptz),
  public.list_family_events(timestamptz,timestamptz),
  public.save_family_event(uuid,integer,text,text,text,timestamptz,timestamptz,integer),
  public.cancel_family_event(uuid) from public, anon;
grant execute on function public.get_family_space(), public.list_family_notes(boolean,integer,timestamptz),
  public.save_family_note(uuid,integer,text,text,text,integer,integer,integer,integer,integer,integer,timestamptz),
  public.move_family_note(uuid,integer,integer,integer,integer,integer,integer),
  public.set_family_note_archived(uuid,boolean,integer,timestamptz),
  public.list_family_events(timestamptz,timestamptz),
  public.save_family_event(uuid,integer,text,text,text,timestamptz,timestamptz,integer),
  public.cancel_family_event(uuid) to authenticated;
