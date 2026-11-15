-- Shared family content survives deletion of its creator's account.
alter table public.family_notes alter column created_by drop not null;
alter table public.family_notes drop constraint family_notes_created_by_fkey;
alter table public.family_notes add constraint family_notes_created_by_fkey
  foreign key (created_by) references auth.users(id) on delete set null;

alter table public.family_events alter column created_by drop not null;
alter table public.family_events drop constraint family_events_created_by_fkey;
alter table public.family_events add constraint family_events_created_by_fkey
  foreign key (created_by) references auth.users(id) on delete set null;

alter table public.family_posts alter column created_by drop not null;
alter table public.family_posts drop constraint family_posts_created_by_fkey;
alter table public.family_posts add constraint family_posts_created_by_fkey
  foreign key (created_by) references auth.users(id) on delete set null;

create or replace function public.family_media_access(p_name text, p_action text)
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
        and (p.created_by=auth.uid() or p.created_by is null)
        and (p.deleted_at is not null or p.image_path is distinct from p_name));
    end if;
  end if;
  return false;
exception when invalid_text_representation then return false;
end $$;

create or replace function public.delete_family_post(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_home uuid := private.family_space_household_id();
begin
  if v_home is null then raise exception 'Akses keluarga ditolak' using errcode='42501'; end if;
  update public.family_posts set deleted_at=coalesce(deleted_at,now()),updated_at=now()
    where id=p_id and household_id=v_home and (created_by=auth.uid() or created_by is null);
  if not found then raise exception 'Kabar tidak ditemukan' using errcode='P0002'; end if;
end $$;
