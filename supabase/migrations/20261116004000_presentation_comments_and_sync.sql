-- Presentation live sync & private guest comments with phone number capture

create table if not exists public.presentation_state (
  id integer primary key default 1 check (id = 1),
  active_tab text not null default 'slides',
  current_slide integer not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.presentation_state (id, active_tab, current_slide)
values (1, 'slides', 0)
on conflict (id) do nothing;

create table if not exists public.presentation_comments (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null,
  guest_phone text not null,
  guest_token text not null,
  slide_index integer not null default 0,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.presentation_state enable row level security;
alter table public.presentation_comments enable row level security;

-- Revoke direct table access so everything goes through secure RPCs
revoke all on public.presentation_state from anon, authenticated;
revoke all on public.presentation_comments from anon, authenticated;

-- 1. Get current presentation state (public for guests & admin)
create or replace function public.get_presentation_state()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.presentation_state%rowtype;
begin
  select * into v_row from public.presentation_state where id = 1;
  return jsonb_build_object(
    'active_tab', coalesce(v_row.active_tab, 'slides'),
    'current_slide', coalesce(v_row.current_slide, 0),
    'updated_at', v_row.updated_at
  );
end;
$$;

-- 2. Set presentation state (Admin only with password check)
create or replace function public.set_presentation_state(
  p_admin_pin text,
  p_active_tab text,
  p_current_slide integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_admin_pin is distinct from 'Jackychan1001' then
    raise exception 'Password admin tidak valid.';
  end if;

  update public.presentation_state
  set active_tab = p_active_tab,
      current_slide = p_current_slide,
      updated_at = now()
  where id = 1;

  return public.get_presentation_state();
end;
$$;

-- 3. Submit comment (Guest submits with name, phone, token, slide, message)
create or replace function public.submit_presentation_comment(
  p_guest_name text,
  p_guest_phone text,
  p_guest_token text,
  p_slide_index integer,
  p_message text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new public.presentation_comments%rowtype;
begin
  if length(trim(coalesce(p_guest_name, ''))) < 1 then
    raise exception 'Nama wajib diisi.';
  end if;
  if length(trim(coalesce(p_guest_phone, ''))) < 5 then
    raise exception 'Nomor HP wajib diisi.';
  end if;
  if length(trim(coalesce(p_message, ''))) < 1 then
    raise exception 'Komentar tidak boleh kosong.';
  end if;

  insert into public.presentation_comments (
    guest_name,
    guest_phone,
    guest_token,
    slide_index,
    message
  )
  values (
    trim(p_guest_name),
    trim(p_guest_phone),
    trim(p_guest_token),
    coalesce(p_slide_index, 0),
    trim(p_message)
  )
  returning * into v_new;

  return jsonb_build_object(
    'id', v_new.id,
    'guest_name', v_new.guest_name,
    'guest_phone', v_new.guest_phone,
    'slide_index', v_new.slide_index,
    'message', v_new.message,
    'created_at', v_new.created_at
  );
end;
$$;

-- 4. Get ONLY my own comments (for Guest privacy)
create or replace function public.get_my_presentation_comments(
  p_guest_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res jsonb;
begin
  if length(trim(coalesce(p_guest_token, ''))) < 5 then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', c.id,
      'guest_name', c.guest_name,
      'slide_index', c.slide_index,
      'message', c.message,
      'created_at', c.created_at
    ) order by c.created_at desc
  ), '[]'::jsonb)
  into v_res
  from public.presentation_comments c
  where c.guest_token = trim(p_guest_token);

  return v_res;
end;
$$;

-- 5. Get ALL comments (for Admin only with password check)
create or replace function public.get_all_presentation_comments(
  p_admin_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res jsonb;
begin
  if p_admin_pin is distinct from 'Jackychan1001' then
    raise exception 'Password admin tidak valid.';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', c.id,
      'guest_name', c.guest_name,
      'guest_phone', c.guest_phone,
      'slide_index', c.slide_index,
      'message', c.message,
      'created_at', c.created_at
    ) order by c.created_at desc
  ), '[]'::jsonb)
  into v_res
  from public.presentation_comments c;

  return v_res;
end;
$$;

grant execute on function public.get_presentation_state() to anon, authenticated;
grant execute on function public.set_presentation_state(text, text, integer) to anon, authenticated;
grant execute on function public.submit_presentation_comment(text, text, text, integer, text) to anon, authenticated;
grant execute on function public.get_my_presentation_comments(text) to anon, authenticated;
grant execute on function public.get_all_presentation_comments(text) to anon, authenticated;
