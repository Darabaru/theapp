-- Migration: Add family_post_comments table and RPCs for family discussion in Kabar Keluarga
-- Forward-only.

create table if not exists public.family_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.family_posts(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  author_name text not null default 'Anggota Keluarga',
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists family_post_comments_post_idx on public.family_post_comments(post_id, created_at asc);

alter table public.family_post_comments enable row level security;
revoke all on public.family_post_comments from public, anon, authenticated;

-- Add a comment to a family post
create or replace function public.add_family_post_comment(
  p_post_id uuid,
  p_body text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_home uuid := private.family_space_household_id();
  v_comment public.family_post_comments%rowtype;
  v_author_name text;
begin
  if v_home is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;
  if p_body is null or char_length(btrim(p_body)) not between 1 and 1000 then
    raise exception 'Komentar tidak valid' using errcode = '22023';
  end if;

  -- Ensure post belongs to the caller's household and is not deleted
  if not exists (select 1 from public.family_posts where id = p_post_id and household_id = v_home and deleted_at is null) then
    raise exception 'Postingan tidak ditemukan' using errcode = 'P0002';
  end if;

  -- Get author display name
  select coalesce(m.full_name, u.raw_user_meta_data->>'full_name', 'Anggota Keluarga')
    into v_author_name
    from auth.users u
    left join public.household_members m on m.household_id = v_home and m.user_id = u.id
   where u.id = auth.uid() limit 1;

  if v_author_name is null or length(btrim(v_author_name)) = 0 then
    v_author_name := 'Anggota Keluarga';
  end if;

  insert into public.family_post_comments (post_id, household_id, created_by, author_name, body)
  values (p_post_id, v_home, auth.uid(), v_author_name, btrim(p_body))
  returning * into v_comment;

  return to_jsonb(v_comment);
end $$;

-- List comments for a family post
create or replace function public.list_family_post_comments(p_post_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_home uuid := private.family_space_household_id();
  v_result jsonb;
begin
  if v_home is null then raise exception 'Akses keluarga ditolak' using errcode = '42501'; end if;

  select coalesce(jsonb_agg(to_jsonb(c) order by c.created_at asc), '[]'::jsonb)
    into v_result
    from public.family_post_comments c
   where c.post_id = p_post_id and c.household_id = v_home;

  return v_result;
end $$;

grant execute on function public.add_family_post_comment(uuid, text) to authenticated;
grant execute on function public.list_family_post_comments(uuid) to authenticated;

-- Seed master sample comments for existing posts in households
do $$
declare
  p record;
  v_author text;
begin
  for p in select id, household_id, created_by from public.family_posts where deleted_at is null loop
    if not exists (select 1 from public.family_post_comments where post_id = p.id) then
      insert into public.family_post_comments (post_id, household_id, created_by, author_name, body)
      values
        (p.id, p.household_id, p.created_by, 'Ibu', 'Aamiin ya rabbal alamin, semangat semuanya 🤲❤️'),
        (p.id, p.household_id, p.created_by, 'Bapak', 'Siap, nanti pulangnya bawa buah ya 🍎')
      on conflict do nothing;
    end if;
  end loop;
end $$;
