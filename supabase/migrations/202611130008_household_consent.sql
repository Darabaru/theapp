create table public.household_requests (
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references public.households(id) on delete cascade,
 kind text not null check(kind in ('invite','code')),
 email text not null,
 applicant uuid references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','accepted','declined')),
 created_at timestamptz not null default now(),
 decided_at timestamptz
);
create unique index household_pending_email on public.household_requests(household_id,email,kind) where status='pending';
create table public.household_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 household_id uuid not null references public.households(id) on delete cascade
);
alter table public.household_requests enable row level security;
alter table public.household_accounts enable row level security;
revoke all on public.household_requests, public.household_accounts from public,anon,authenticated;

create function private.family_email() returns text language sql stable security definer set search_path='' as $$
 select lower(email) from auth.users where id=auth.uid() and email_confirmed_at is not null
$$;
create function private.has_home(u uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.households where primary_owner_user_id=u)
 or exists(select from public.household_members where user_id=u)
 or exists(select from public.household_accounts where user_id=u)
$$;
revoke all on function private.family_email(), private.has_home(uuid) from public,anon,authenticated;

create or replace function public.join_household_by_code(p_code text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare h uuid; mail text:=private.family_email();
begin
 if mail is null or private.has_home(auth.uid()) then raise exception 'Akun belum memenuhi syarat untuk bergabung'; end if;
 select id into h from public.households where household_code=upper(trim(p_code)) and status<>'archived';
 if h is null then raise exception 'Kode rumah tidak ditemukan'; end if;
 insert into public.household_requests(household_id,kind,email,applicant) values(h,'code',mail,auth.uid()) on conflict do nothing;
 return jsonb_build_object('status','pending');
end $$;

create function public.invite_household_email(p_email text) returns uuid
language plpgsql security definer set search_path='' as $$
declare h uuid; rid uuid; mail text:=lower(trim(p_email));
begin
 select id into h from public.households where primary_owner_user_id=auth.uid() and status<>'archived' for update;
 if h is null or private.family_email() is null then raise exception 'Undangan hanya untuk kepala keluarga'; end if;
 if mail is null or length(mail)>254 or mail!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or mail=private.family_email() then raise exception 'Periksa email tujuan'; end if;
 select id into rid from public.household_requests where household_id=h and email=mail and kind='invite' and status='pending';
 if rid is not null then return rid; end if;
 if (select count(*) from public.household_requests where household_id=h and kind='invite' and created_at>now()-interval '1 day')>=20 then raise exception 'Batas undangan harian tercapai'; end if;
 insert into public.household_requests(household_id,kind,email) values(h,'invite',mail) returning id into rid;
 return rid;
end $$;

create function public.family_requests() returns table(id uuid,kind text,email text,head_name text,status text,can_decide boolean)
language sql stable security definer set search_path='' as $$
 select r.id,r.kind,r.email,h.head_name,r.status,r.status='pending' and
 case when r.kind='code' then h.primary_owner_user_id=auth.uid() else r.email=private.family_email() end
 from public.household_requests r join public.households h on h.id=r.household_id
 where h.status<>'archived' and (h.primary_owner_user_id=auth.uid() or
 (r.kind='invite' and r.email=private.family_email()) or r.applicant=auth.uid())
 order by (r.status='pending') desc,r.created_at desc
$$;

create function public.decide_household_request(p_id uuid,p_accept boolean) returns void
language plpgsql security definer set search_path='' as $$
declare r public.household_requests; u uuid; owner_id uuid;
begin
 select * into r from public.household_requests where id=p_id for update;
 select primary_owner_user_id into owner_id from public.households where id=r.household_id and status<>'archived';
 if owner_id is null or private.family_email() is null or p_accept is null then raise exception 'Permintaan tidak tersedia'; end if;
 if r.kind='invite' and r.email=private.family_email() then u:=auth.uid();
 elsif r.kind='code' and owner_id=auth.uid() then u:=r.applicant;
 else raise exception 'Keputusan tidak diizinkan'; end if;
 if r.status <> 'pending' then return; end if;
 if p_accept then
   perform pg_advisory_xact_lock(hashtextextended(u::text,0));
   if private.has_home(u) then raise exception 'Akun sudah terhubung ke rumah'; end if;
   insert into public.household_accounts values(u,r.household_id);
 end if;
 update public.household_requests set status=case when p_accept then 'accepted' else 'declined' end,decided_at=now() where id=p_id;
end $$;
revoke all on function public.join_household_by_code(text),public.invite_household_email(text),public.family_requests(),public.decide_household_request(uuid,boolean) from public,anon;
grant execute on function public.join_household_by_code(text),public.invite_household_email(text),public.family_requests(),public.decide_household_request(uuid,boolean) to authenticated;

CREATE OR REPLACE FUNCTION public.get_my_household()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_hh record;
  v_members jsonb;
  v_posyandu jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Unauthenticated');
  END IF;

  -- Cari household dari primary_owner atau linked member
  SELECT h.* INTO v_hh
  FROM public.households h
  LEFT JOIN public.household_members m ON m.household_id = h.id AND m.user_id = v_uid
  WHERE h.primary_owner_user_id = v_uid OR m.user_id = v_uid OR EXISTS (SELECT FROM public.household_accounts a WHERE a.household_id=h.id AND a.user_id=v_uid)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('has_household', false);
  END IF;

  -- Ambil semua anggota
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', m.id,
      'household_id', m.household_id,
      'user_id', m.user_id,
      'nik', m.nik,
      'full_name', m.full_name,
      'relationship', m.relationship,
      'gender', m.gender,
      'birth_place', m.birth_place,
      'birth_date', m.birth_date,
      'blood_type', m.blood_type,
      'bpjs_number', m.bpjs_number,
      'is_pregnant', m.is_pregnant,
      'is_disability', m.is_disability,
      'qr_token', m.qr_token,
      'created_at', m.created_at
    ) ORDER BY 
      CASE m.relationship
        WHEN 'kepala_keluarga' THEN 1
        WHEN 'istri' THEN 2
        WHEN 'suami' THEN 3
        WHEN 'anak' THEN 4
        WHEN 'orang_tua' THEN 5
        ELSE 6
      END, m.birth_date ASC
  ) INTO v_members
  FROM public.household_members m
  WHERE m.household_id = v_hh.id;

  -- Ambil data Posyandu terhubung jika ada
  IF v_hh.posyandu_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'id', p.id,
      'name', p.name,
      'code', p.code,
      'rw', p.rw,
      'rt', p.rt,
      'address', p.address,
      'leader_name', p.leader_name,
      'leader_phone', p.leader_phone,
      'operational_schedule', p.operational_schedule
    ) INTO v_posyandu
    FROM public.posyandu_units p
    WHERE p.id = v_hh.posyandu_id;
  END IF;

  RETURN jsonb_build_object(
    'has_household', true,
    'household', jsonb_build_object('is_owner',v_hh.primary_owner_user_id=v_uid,
      'id', v_hh.id,
      'kk_number', v_hh.kk_number,
      'household_code', v_hh.household_code,
      'head_name', v_hh.head_name,
      'head_nik', v_hh.head_nik,
      'address_street', v_hh.address_street,
      'rt', v_hh.rt,
      'rw', v_hh.rw,
      'subdistrict', v_hh.subdistrict,
      'district', v_hh.district,
      'city', v_hh.city,
      'house_landmark', v_hh.house_landmark,
      'contact_phone', v_hh.contact_phone,
      'status', v_hh.status,
      'posyandu_id', v_hh.posyandu_id,
      'posyandu', v_posyandu
    ),
    'members', coalesce(v_members, '[]'::jsonb)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_household(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_posyandu_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_hh record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  perform pg_advisory_xact_lock(hashtextextended(v_uid::text,0));
  if private.has_home(v_uid) and not exists(select from public.households where primary_owner_user_id=v_uid) then raise exception 'Akun sudah menjadi anggota rumah'; end if;
  -- Periksa apakah sudah punya rumah
  SELECT * INTO v_hh FROM public.households
  WHERE primary_owner_user_id = v_uid LIMIT 1;

  IF FOUND THEN
    UPDATE public.households
    SET kk_number = p_kk_number,
        head_name = p_head_name,
        head_nik = p_head_nik,
        address_street = p_address_street,
        rt = p_rt,
        rw = p_rw,
        subdistrict = coalesce(p_subdistrict, 'Cipondoh Indah'),
        district = coalesce(p_district, 'Cipondoh'),
        house_landmark = p_house_landmark,
        contact_phone = p_contact_phone,
        posyandu_id = p_posyandu_id,
        updated_at = now()
    WHERE id = v_hh.id
    RETURNING * INTO v_hh;
  ELSE
    INSERT INTO public.households (
      primary_owner_user_id, kk_number, head_name, head_nik, address_street,
      rt, rw, subdistrict, district, city, house_landmark, contact_phone, posyandu_id
    ) VALUES (
      v_uid, p_kk_number, p_head_name, p_head_nik, p_address_street,
      p_rt, p_rw, coalesce(p_subdistrict, 'Cipondoh Indah'), coalesce(p_district, 'Cipondoh'), 'Kota Tangerang',
      p_house_landmark, p_contact_phone, p_posyandu_id
    ) RETURNING * INTO v_hh;
  END IF;

  RETURN jsonb_build_object('success', true, 'household_id', v_hh.id, 'household_code', v_hh.household_code);
END;
$function$;

CREATE OR REPLACE FUNCTION public.preview_case_qr(p_token uuid)
 RETURNS TABLE(task_id uuid, registration_id uuid, full_name text, person_type text, guardian_name text, contact_phone text, visit_address text, area_code text, referral_code text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select t.id,r.id,r.full_name,r.person_type,r.guardian_name,r.contact_phone,r.visit_address,r.area_code,r.referral_code
 from public.case_qr_tokens q join public.registration_cases r on r.id=q.registration_id
 join public.kader_tasks t on t.registration_id=r.id and t.status='assigned' and t.kader_user_id=auth.uid()
 where q.token=p_token and q.expires_at>statement_timestamp() and q.consumed_at is null
 and q.issued_by=r.owner_user_id and r.status='assigned' and r.identity_confirmed_at is null
 and r.owner_user_id<>auth.uid()
 and exists(select from public.account_roles a where a.user_id=auth.uid() and a.role_code in ('admin','kader') and a.revoked_at is null)
 and not exists(select from public.households h where
    (h.primary_owner_user_id=auth.uid() or exists(select from public.household_accounts a where a.household_id=h.id and a.user_id=auth.uid()) or exists(select from public.household_members m where m.household_id=h.id and m.user_id=auth.uid()))
    and (h.primary_owner_user_id=r.owner_user_id or exists(select from public.household_accounts a where a.household_id=h.id and a.user_id=r.owner_user_id) or exists(select from public.household_members m where m.household_id=h.id and m.user_id=r.owner_user_id)))
$function$;
