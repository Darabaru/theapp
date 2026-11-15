-- Identity profile ciphertext is separate from browser session metadata.
create table private.identity_key (
 id boolean primary key default true check(id), secret text not null
);
insert into private.identity_key(secret) values(encode(extensions.gen_random_bytes(32),'hex'));
create table private.identity_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 payload bytea not null, updated_at timestamptz not null default now()
);
create table private.identity_readers(user_id uuid primary key references auth.users(id));
create table private.identity_access_log(
 id bigint generated always as identity primary key,
 actor uuid not null, subject uuid not null, reason text not null, opened_at timestamptz not null default now()
);
revoke all on private.identity_key,private.identity_profiles,private.identity_readers,private.identity_access_log from public,anon,authenticated;

create function public.get_my_identity() returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null then raise exception 'Masuk terlebih dahulu' using errcode='42501'; end if;
 select extensions.pgp_sym_decrypt(p.payload,k.secret)::jsonb into result
 from private.identity_profiles p cross join private.identity_key k where p.user_id=auth.uid();
 return coalesce(result,'{}'::jsonb);
end $$;
create function public.save_my_identity(p_data jsonb) returns void language plpgsql security definer set search_path='' as $$
declare clean jsonb;
begin
 if auth.uid() is null then raise exception 'Masuk terlebih dahulu' using errcode='42501'; end if;
 if p_data->>'nik' !~ '^[0-9]{16}$' or p_data->>'nik' is null then raise exception 'NIK harus 16 angka'; end if;
 select jsonb_object_agg(key,value) into clean from jsonb_each(p_data)
 where key=any(array['nik','kk_number','birth_place','birth_date','gender','religion','blood_type','marital_status','occupation','address_ktp']);
 if octet_length(clean::text)>12000 then raise exception 'Data terlalu panjang'; end if;
 insert into private.identity_profiles(user_id,payload) select auth.uid(),extensions.pgp_sym_encrypt(clean::text,secret,'cipher-algo=aes256') from private.identity_key
 on conflict(user_id) do update set payload=excluded.payload,updated_at=now();
end $$;
create function public.open_identity_review(p_user uuid,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or not exists(select from private.identity_readers where user_id=auth.uid()) then
 raise exception 'Pemeriksa berwenang diperlukan' using errcode='42501'; end if;
 if length(trim(p_reason))<10 or p_reason is null then raise exception 'Alasan pemeriksaan diperlukan'; end if;
 select extensions.pgp_sym_decrypt(p.payload,k.secret)::jsonb into result from private.identity_profiles p cross join private.identity_key k where p.user_id=p_user;
 insert into private.identity_access_log(actor,subject,reason) values(auth.uid(),p_user,trim(p_reason));
 return result;
end $$;
revoke all on function public.get_my_identity(),public.save_my_identity(jsonb),public.open_identity_review(uuid,text) from public,anon;
grant execute on function public.get_my_identity(),public.save_my_identity(jsonb),public.open_identity_review(uuid,text) to authenticated;

-- Preserve existing identities before removing their session metadata copies.
insert into private.identity_profiles(user_id,payload)
select u.id,extensions.pgp_sym_encrypt(d.payload::text,k.secret,'cipher-algo=aes256')
from auth.users u cross join private.identity_key k cross join lateral(
 select jsonb_object_agg(key,value) payload from jsonb_each(coalesce(u.raw_user_meta_data,'{}'::jsonb))
 where key=any(array['nik','kk_number','birth_place','birth_date','gender','religion','blood_type','marital_status','occupation','address_ktp'])
) d where d.payload is not null on conflict(user_id) do nothing;
update auth.users set raw_user_meta_data=raw_user_meta_data-array['nik','kk_number','birth_place','birth_date','gender','religion','blood_type','marital_status','occupation','address_ktp']
where raw_user_meta_data ?| array['nik','kk_number','birth_place','birth_date','gender','religion','blood_type','marital_status','occupation','address_ktp'];

CREATE OR REPLACE FUNCTION public.list_account_candidates()
 RETURNS TABLE(user_id uuid, email text, display_name text, intent text, is_kader boolean, is_identity_complete boolean, phone text, address text, nik text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    u.id AS user_id,
    u.email,
    coalesce(
      nullif(btrim(h.head_name), ''),
      nullif(btrim(r.full_name), ''),
      nullif(btrim(u.raw_user_meta_data->>'display_name'), ''),
      u.email
    ) AS display_name,
    'warga'::text AS intent,
    EXISTS (
      SELECT 1 FROM public.account_roles ar
      WHERE ar.user_id = u.id AND ar.role_code = 'kader' AND ar.revoked_at IS NULL
    ) AS is_kader,
    (
      (r.id IS NOT NULL OR h.id IS NOT NULL)
      AND coalesce(nullif(btrim(h.head_name), ''), nullif(btrim(r.full_name), ''), nullif(btrim(u.raw_user_meta_data->>'display_name'), '')) IS NOT NULL
      AND coalesce(nullif(btrim(h.contact_phone), ''), nullif(btrim(r.contact_phone), ''), nullif(btrim(u.raw_user_meta_data->>'phone_number'), '')) IS NOT NULL
      AND coalesce(nullif(btrim(h.address_street), ''), nullif(btrim(r.visit_address), '')) IS NOT NULL
    ) AS is_identity_complete,
    coalesce(
      nullif(btrim(h.contact_phone), ''),
      nullif(btrim(r.contact_phone), ''),
      nullif(btrim(u.raw_user_meta_data->>'phone_number'), ''),
      ''
    ) AS phone,
    coalesce(
      nullif(btrim(h.address_street), ''),
      nullif(btrim(r.visit_address), ''),
      ''
    ) AS address,
    ''::text AS nik,
    u.created_at
  FROM auth.users u
  JOIN public.account_roles me ON me.user_id = auth.uid()
    AND me.role_code = 'admin' AND me.revoked_at IS NULL
  LEFT JOIN LATERAL (
    SELECT rc.* FROM public.registration_cases rc
    WHERE rc.owner_user_id = u.id
    ORDER BY (rc.person_type = 'adult') DESC, rc.created_at DESC
    LIMIT 1
  ) r ON true
  LEFT JOIN LATERAL (
    SELECT hh.* FROM public.households hh
    WHERE hh.primary_owner_user_id = u.id
    ORDER BY hh.created_at DESC
    LIMIT 1
  ) h ON true
  WHERE auth.jwt()->>'aal' = 'aal2' AND exists(select from public.account_roles a where a.user_id=auth.uid() and a.role_code='admin' and a.revoked_at is null)
    AND u.email_confirmed_at IS NOT NULL
    AND u.id <> auth.uid()
  ORDER BY u.created_at DESC
  LIMIT 200;
$function$;
CREATE OR REPLACE FUNCTION public.check_citizen_identity_completeness(p_email text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user record;
  v_reg record;
  v_hh record;
  v_member record;
  v_full_name text := '';
  v_nik text := '';
  v_kk text := '';
  v_phone text := '';
  v_address text := '';
  v_rt text := '';
  v_rw text := '';
  v_has_reg boolean := false;
  v_has_hh boolean := false;
  v_is_complete boolean := false;
  v_is_kader boolean := false;
  v_missing text[] := ARRAY[]::text[];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  if not exists(select from public.account_roles where user_id=auth.uid() and role_code='admin' and revoked_at is null)
    and not exists(select from public.posyandu_units where leader_user_id=auth.uid()) then
    raise exception 'Pemeriksa atau ketua diperlukan' using errcode='42501'; end if;
  SELECT u.id, u.email, u.email_confirmed_at, u.raw_user_meta_data
  INTO v_user
  FROM auth.users u
  WHERE lower(btrim(u.email)) = lower(btrim(p_email))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'exists', false,
      'found_account', false,
      'is_complete', false,
      'email', btrim(p_email),
      'missing_fields', jsonb_build_array('Belum membuat akun Warga di warga.darabaru.online'),
      'message', 'Email ini belum terdaftar sebagai akun di warga.darabaru.online.'
    );
  END IF;

  SELECT * INTO v_reg
  FROM public.registration_cases r
  WHERE r.owner_user_id = v_user.id
  ORDER BY (r.person_type = 'adult') DESC, r.created_at DESC
  LIMIT 1;

  IF FOUND THEN
    v_has_reg := true;
  END IF;

  SELECT h.* INTO v_hh
  FROM public.households h
  LEFT JOIN public.household_members m ON m.household_id = h.id AND m.user_id = v_user.id
  WHERE h.primary_owner_user_id = v_user.id OR m.user_id = v_user.id
  ORDER BY h.created_at DESC
  LIMIT 1;

  IF FOUND THEN
    v_has_hh := true;
    SELECT m.* INTO v_member
    FROM public.household_members m
    WHERE m.household_id = v_hh.id
      AND (m.user_id = v_user.id OR m.relationship = 'kepala_keluarga')
    ORDER BY (m.user_id = v_user.id) DESC, m.created_at ASC
    LIMIT 1;
  END IF;

  v_full_name := coalesce(
    nullif(btrim(v_member.full_name), ''),
    nullif(btrim(v_hh.head_name), ''),
    nullif(btrim(v_reg.full_name), ''),
    nullif(btrim(v_user.raw_user_meta_data->>'display_name'), ''),
    ''
  );

  v_nik := coalesce(
    nullif(btrim(v_member.nik), ''),
    nullif(btrim(v_hh.head_nik), ''),
    ''
  );

  v_kk := coalesce(
    nullif(btrim(v_hh.kk_number), ''),
    ''
  );

  v_phone := coalesce(
    nullif(btrim(v_hh.contact_phone), ''),
    nullif(btrim(v_reg.contact_phone), ''),
    nullif(btrim(v_member.phone), ''),
    nullif(btrim(v_user.raw_user_meta_data->>'phone_number'), ''),
    nullif(btrim(v_user.raw_user_meta_data->>'phone'), ''),
    ''
  );

  v_address := coalesce(
    nullif(btrim(v_hh.address_street), ''),
    nullif(btrim(v_reg.visit_address), ''),
    ''
  );

  v_rt := coalesce(nullif(btrim(v_hh.rt), ''), '');
  v_rw := coalesce(nullif(btrim(v_hh.rw), ''), '');

  IF NOT v_has_reg AND NOT v_has_hh THEN
    v_missing := array_append(v_missing, 'Formulir Identitas Warga (/warga/daftar) atau Kartu Keluarga (/warga/keluarga)');
  END IF;
  IF v_full_name = '' THEN
    v_missing := array_append(v_missing, 'Nama Lengkap sesuai KTP');
  END IF;
  IF v_phone = '' THEN
    v_missing := array_append(v_missing, 'Nomor WhatsApp / Telepon Aktif');
  END IF;
  IF v_address = '' THEN
    v_missing := array_append(v_missing, 'Alamat Rumah RT/RW');
  END IF;

  v_is_complete := (v_has_reg OR v_has_hh) AND v_full_name <> '' AND v_phone <> '' AND v_address <> '';

  SELECT EXISTS (
    SELECT 1 FROM public.account_roles ar
    WHERE ar.user_id = v_user.id AND ar.role_code = 'kader' AND ar.revoked_at IS NULL
  ) INTO v_is_kader;

  RETURN jsonb_build_object(
    'exists', true,
    'found_account', true,
    'user_id', v_user.id,
    'email', v_user.email,
    'email_confirmed', (v_user.email_confirmed_at IS NOT NULL),
    'is_complete', v_is_complete,
    'has_registration_case', v_has_reg,
    'has_household', v_has_hh,
    'is_already_kader', v_is_kader,
    'full_name', v_full_name,
    'nik', case when v_nik<>'' then '************'||right(v_nik,4) else '' end,
    'kk_number', case when v_kk<>'' then '************'||right(v_kk,4) else '' end,
    'phone', v_phone,
    'address', v_address,
    'rt', v_rt,
    'rw', v_rw,
    'missing_fields', to_jsonb(v_missing),
    'message', CASE
      WHEN v_is_complete THEN 'Identitas warga lengkap dan siap diangkat sebagai Kader.'
      ELSE 'Warga belum melengkapi identitas di warga.darabaru.online (' || array_to_string(v_missing, ', ') || ').'
    END
  );
END;
$function$;
