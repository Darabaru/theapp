-- Full Backend for DaraBaru Live Presentation:
-- 1. Automatic Guest Attendance Book (presentation_guests) with phone number capture on boarding
-- 2. Private Guest Comments & Admin Moderation (presentation_comments)
-- 3. Live Session State (is_live, active_tab, current_slide, highlighted_comment)

alter table public.presentation_state
  add column if not exists is_live boolean not null default true,
  add column if not exists highlighted_comment_id uuid null,
  add column if not exists highlighted_comment jsonb null,
  add column if not exists session_started_at timestamptz not null default now();

create table if not exists public.presentation_guests (
  id uuid primary key default gen_random_uuid(),
  guest_token text not null unique,
  guest_name text not null,
  guest_phone text not null,
  first_joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

alter table public.presentation_guests enable row level security;
revoke all on public.presentation_guests from anon, authenticated;

-- 1. Register or update guest on boarding (Captures Name & Phone immediately)
create or replace function public.register_presentation_guest(
  p_guest_name text,
  p_guest_phone text,
  p_guest_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_guest public.presentation_guests%rowtype;
begin
  if length(trim(coalesce(p_guest_name, ''))) < 2 then
    raise exception 'Nama lengkap wajib diisi.';
  end if;
  if length(trim(coalesce(p_guest_phone, ''))) < 6 then
    raise exception 'Nomor HP / WhatsApp wajib diisi.';
  end if;
  if length(trim(coalesce(p_guest_token, ''))) < 5 then
    raise exception 'Token sesi tamu tidak valid.';
  end if;

  insert into public.presentation_guests (
    guest_token,
    guest_name,
    guest_phone,
    first_joined_at,
    last_seen_at
  )
  values (
    trim(p_guest_token),
    trim(p_guest_name),
    trim(p_guest_phone),
    now(),
    now()
  )
  on conflict (guest_token) do update
  set guest_name = excluded.guest_name,
      guest_phone = excluded.guest_phone,
      last_seen_at = now()
  returning * into v_guest;

  return jsonb_build_object(
    'guest', jsonb_build_object(
      'id', v_guest.id,
      'guest_name', v_guest.guest_name,
      'guest_phone', v_guest.guest_phone,
      'guest_token', v_guest.guest_token
    ),
    'state', public.get_presentation_state()
  );
end;
$$;

-- 2. Get current presentation state (public for guests & admin)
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
    'is_live', coalesce(v_row.is_live, true),
    'active_tab', coalesce(v_row.active_tab, 'slides'),
    'current_slide', coalesce(v_row.current_slide, 0),
    'highlighted_comment_id', v_row.highlighted_comment_id,
    'highlighted_comment', v_row.highlighted_comment,
    'session_started_at', v_row.session_started_at,
    'updated_at', v_row.updated_at
  );
end;
$$;

-- 3. Set presentation state (Admin only: slide, tab, live status, highlighted comment)
drop function if exists public.set_presentation_state(text, text, integer);

create or replace function public.set_presentation_state(
  p_admin_pin text,
  p_active_tab text,
  p_current_slide integer,
  p_is_live boolean default true,
  p_highlighted_comment_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_comment public.presentation_comments%rowtype;
  v_highlight jsonb := null;
begin
  if p_admin_pin is distinct from 'Jackychan1001' then
    raise exception 'Password admin tidak valid.';
  end if;

  if p_highlighted_comment_id is not null then
    select * into v_comment
    from public.presentation_comments
    where id = p_highlighted_comment_id;

    if found then
      v_highlight := jsonb_build_object(
        'id', v_comment.id,
        'guest_name', v_comment.guest_name,
        'slide_index', v_comment.slide_index,
        'message', v_comment.message,
        'created_at', v_comment.created_at
      );
    end if;
  end if;

  update public.presentation_state
  set active_tab = coalesce(p_active_tab, active_tab),
      current_slide = coalesce(p_current_slide, current_slide),
      is_live = coalesce(p_is_live, is_live),
      highlighted_comment_id = v_comment.id,
      highlighted_comment = v_highlight,
      updated_at = now()
  where id = 1;

  return public.get_presentation_state();
end;
$$;

-- 4. Start or End Presentation Session (When Admin logs in or logs out)
create or replace function public.start_or_end_presentation_session(
  p_admin_pin text,
  p_is_live boolean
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

  if p_is_live then
    update public.presentation_state
    set is_live = true,
        session_started_at = now(),
        updated_at = now()
    where id = 1;
  else
    update public.presentation_state
    set is_live = false,
        highlighted_comment_id = null,
        highlighted_comment = null,
        updated_at = now()
    where id = 1;
  end if;

  return public.get_presentation_state();
end;
$$;

-- 5. Submit comment (Also ensures guest is recorded in presentation_guests)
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

  -- Upsert into attendance book as well
  insert into public.presentation_guests (
    guest_token,
    guest_name,
    guest_phone,
    first_joined_at,
    last_seen_at
  )
  values (
    trim(p_guest_token),
    trim(p_guest_name),
    trim(p_guest_phone),
    now(),
    now()
  )
  on conflict (guest_token) do update
  set guest_name = excluded.guest_name,
      guest_phone = excluded.guest_phone,
      last_seen_at = now();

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
    coalesce(p_slide_index, 1),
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

-- 6. Admin full dashboard: returns both ALL comments and ALL registered guests
create or replace function public.get_admin_presentation_dashboard(
  p_admin_pin text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_comments jsonb;
  v_guests jsonb;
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
  into v_comments
  from public.presentation_comments c;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', g.id,
      'guest_name', g.guest_name,
      'guest_phone', g.guest_phone,
      'first_joined_at', g.first_joined_at,
      'last_seen_at', g.last_seen_at
    ) order by g.last_seen_at desc
  ), '[]'::jsonb)
  into v_guests
  from public.presentation_guests g;

  return jsonb_build_object(
    'comments', v_comments,
    'guests', v_guests,
    'state', public.get_presentation_state()
  );
end;
$$;

grant execute on function public.register_presentation_guest(text, text, text) to anon, authenticated;
grant execute on function public.get_presentation_state() to anon, authenticated;
grant execute on function public.set_presentation_state(text, text, integer, boolean, uuid) to anon, authenticated;
grant execute on function public.start_or_end_presentation_session(text, boolean) to anon, authenticated;
grant execute on function public.submit_presentation_comment(text, text, text, integer, text) to anon, authenticated;
grant execute on function public.get_my_presentation_comments(text) to anon, authenticated;
grant execute on function public.get_all_presentation_comments(text) to anon, authenticated;
grant execute on function public.get_admin_presentation_dashboard(text) to anon, authenticated;
