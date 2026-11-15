-- Existing text columns retain only the last four digits for operational readers.
alter table public.households add column kk_cipher bytea, add column head_nik_cipher bytea;
alter table public.household_members add column nik_cipher bytea, add column nik_lookup bytea;
create index household_members_nik_lookup_idx on public.household_members(nik_lookup);

create function private.family_seal(value text) returns bytea language sql volatile strict set search_path='' as $$
 select extensions.pgp_sym_encrypt(value, secret, 'cipher-algo=aes256') from private.identity_key where id
$$;
create function private.family_open(value bytea) returns text language sql stable strict set search_path='' as $$
 select extensions.pgp_sym_decrypt(value, secret) from private.identity_key where id
$$;
create function private.family_lookup(value text) returns bytea language sql stable strict set search_path='' as $$
 select extensions.hmac('household-nik:' || trim(value), secret, 'sha256') from private.identity_key where id
$$;
create function private.family_mask(value text) returns text language sql immutable strict set search_path='' as $$
 select case when value='' then '' when length(value)<=4 then '****' else '************'||right(value,4) end
$$;
create function private.seal_family_identity() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from private.identity_key where id) then raise exception 'Kunci identitas tidak tersedia'; end if;
 if tg_table_name='households' then
  if tg_op='INSERT' or old.kk_cipher is null or new.kk_number is distinct from old.kk_number then
   new.kk_cipher:=private.family_seal(new.kk_number);
   new.kk_number:=private.family_mask(new.kk_number);
  end if;
  if tg_op='INSERT' or old.head_nik_cipher is null or new.head_nik is distinct from old.head_nik then
   new.head_nik_cipher:=private.family_seal(new.head_nik);
   new.head_nik:=private.family_mask(new.head_nik);
  end if;
 else
  if tg_op='INSERT' or old.nik_cipher is null or new.nik is distinct from old.nik then
   new.nik_lookup:=private.family_lookup(new.nik);
   new.nik_cipher:=private.family_seal(new.nik);
   new.nik:=private.family_mask(new.nik);
  end if;
 end if;
 return new;
end $$;
revoke all on function private.family_open(bytea),private.family_seal(text),private.family_mask(text),private.family_lookup(text),private.seal_family_identity() from public,anon,authenticated,service_role;
create trigger seal_household before insert or update of kk_number,head_nik on public.households for each row execute function private.seal_family_identity();
create trigger seal_member before insert or update of nik on public.household_members for each row execute function private.seal_family_identity();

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
      'nik', case when m.user_id=v_uid or v_hh.primary_owner_user_id=v_uid then private.family_open(m.nik_cipher) else m.nik end,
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
      'kk_number', case when v_hh.primary_owner_user_id=v_uid then private.family_open(v_hh.kk_cipher) else v_hh.kk_number end,
      'household_code', v_hh.household_code,
      'head_name', v_hh.head_name,
      'head_nik', case when v_hh.primary_owner_user_id=v_uid then private.family_open(v_hh.head_nik_cipher) else v_hh.head_nik end,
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
CREATE OR REPLACE FUNCTION public.scan_posyandu_citizen_qr(p_qr_token text, p_posyandu_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_kader_uid uuid := auth.uid();
  v_member record;
  v_hh record;
  v_pos_id uuid := p_posyandu_id;
  v_age_months integer;
  v_age_years integer;
  v_target_group text;
BEGIN
  -- Pastikan aktor adalah kader atau admin
  IF NOT EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = v_kader_uid AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya kader Posyandu terdaftar yang dapat memindai QR Warga.';
  END IF;

  -- Cari data warga berdasarkan QR token atau NIK
  SELECT m.* INTO v_member
  FROM public.household_members m
  WHERE m.qr_token = trim(p_qr_token) OR m.nik_lookup = private.family_lookup(trim(p_qr_token))
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Warga tidak ditemukan untuk QR Token / NIK ini. Periksa kembali atau daftarkan ke Kartu Keluarga.';
  END IF;

  -- Ambil data household
  SELECT * INTO v_hh FROM public.households WHERE id = v_member.household_id;

  -- Tentukan posyandu_id jika tidak dipass
  IF v_pos_id IS NULL THEN
    v_pos_id := v_hh.posyandu_id;
  END IF;

  IF v_pos_id IS NULL OR public.my_form_input(v_pos_id) IS NOT TRUE THEN
    RAISE EXCEPTION 'Pilih Posyandu yang dapat Anda layani' USING ERRCODE='42501';
  END IF;

  -- Hitung umur dalam bulan & tahun
  v_age_months := (DATE_PART('year', CURRENT_DATE) - DATE_PART('year', v_member.birth_date)) * 12 +
                  (DATE_PART('month', CURRENT_DATE) - DATE_PART('month', v_member.birth_date));
  v_age_years := v_age_months / 12;

  -- Klasifikasi kelompok ILP
  IF v_member.is_pregnant THEN
    v_target_group := 'Ibu Hamil / Nifas';
  ELSIF v_age_months <= 12 THEN
    v_target_group := 'Bayi (0 - 12 Bulan)';
  ELSIF v_age_months <= 71 THEN
    v_target_group := 'Balita (13 - 71 Bulan)';
  ELSIF v_age_years < 19 THEN
    v_target_group := 'Remaja (6 - 18 Tahun)';
  ELSIF v_age_years >= 60 THEN
    v_target_group := 'Lansia (60+ Tahun)';
  ELSE
    v_target_group := 'Usia Dewasa (19 - 59 Tahun)';
  END IF;

  -- Catat kehadiran Meja 1 otomatis di posyandu_attendance_logs
  IF v_pos_id IS NOT NULL THEN
    INSERT INTO public.posyandu_attendance_logs (
      posyandu_id, member_id, household_id, scanned_by_kader_id, attendance_date, service_categories
    ) VALUES (
      v_pos_id, v_member.id, v_hh.id, v_kader_uid, CURRENT_DATE, jsonb_build_array(v_target_group)
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'member', jsonb_build_object(
      'id', v_member.id,
      'nik', v_member.nik,
      'full_name', v_member.full_name,
      'relationship', v_member.relationship,
      'gender', v_member.gender,
      'birth_date', v_member.birth_date,
      'age_months', v_age_months,
      'age_years', v_age_years,
      'target_group', v_target_group,
      'blood_type', v_member.blood_type,
      'bpjs_number', v_member.bpjs_number,
      'is_pregnant', v_member.is_pregnant,
      'qr_token', v_member.qr_token
    ),
    'household', jsonb_build_object(
      'id', v_hh.id,
      'kk_number', v_hh.kk_number,
      'head_name', v_hh.head_name,
      'head_nik', v_hh.head_nik,
      'address_street', v_hh.address_street,
      'rt', v_hh.rt,
      'rw', v_hh.rw,
      'subdistrict', v_hh.subdistrict,
      'district', v_hh.district,
      'house_landmark', v_hh.house_landmark,
      'contact_phone', v_hh.contact_phone
    ),
    'attendance_recorded', true,
    'scanned_at', now()
  );
END;
$function$;
-- All writes go through the household procedures. Existing RLS still filters reads.
revoke all on public.households, public.household_members from anon,authenticated;
do $$ declare rel regclass; cols text; begin
 foreach rel in array array['public.households'::regclass,'public.household_members'::regclass] loop
  select string_agg(quote_ident(attname),', ' order by attnum) into cols from pg_attribute
  where attrelid=rel and attnum>0 and not attisdropped and attname not in ('kk_cipher','head_nik_cipher','nik_cipher','nik_lookup');
  execute format('grant select (%s) on %s to authenticated',cols,rel);
 end loop;
end $$;
