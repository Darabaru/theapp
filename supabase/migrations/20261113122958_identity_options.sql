create table public.identity_options (
 category text not null, code text not null, label text not null, position integer not null,
 primary key(category,code)
);
alter table public.identity_options enable row level security;
revoke all on public.identity_options from public,anon,authenticated;
grant select on public.identity_options to authenticated;
create policy read_identity_options on public.identity_options for select to authenticated using(true);
insert into public.identity_options values
('gender','P','Perempuan',0),
('gender','L','Laki-laki',1),
('religion','Islam','Islam',0),
('religion','Kristen','Kristen',1),
('religion','Katolik','Katolik',2),
('religion','Hindu','Hindu',3),
('religion','Buddha','Buddha',4),
('religion','Konghucu','Konghucu',5),
('blood','A','A',0),
('blood','B','B',1),
('blood','AB','AB',2),
('blood','O','O',3),
('blood','tidak_tahu','Tidak Tahu',4),
('marital','Kawin','Kawin',0),
('marital','Belum Kawin','Belum Kawin',1),
('marital','Cerai Hidup','Cerai Hidup',2),
('marital','Cerai Mati','Cerai Mati',3),
('relation','anak','Anak (Balita / Remaja)',0),
('relation','istri','Istri',1),
('relation','suami','Suami',2),
('relation','orang_tua','Orang Tua / Lansia',3),
('relation','famili_lain','Famili Lain',4);

alter table public.households alter city drop not null, alter city drop default,
 alter district drop default, alter subdistrict drop default;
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
        subdistrict = p_subdistrict,
        district = p_district,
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
      p_rt, p_rw, p_subdistrict, p_district, null,
      p_house_landmark, p_contact_phone, p_posyandu_id
    ) RETURNING * INTO v_hh;
  END IF;

  RETURN jsonb_build_object('success', true, 'household_id', v_hh.id, 'household_code', v_hh.household_code);
END;
$function$;
create function public.save_household_address(p_kk_number text,p_head_name text,p_head_nik text,p_address_street text,p_rt text,p_rw text,p_subdistrict text,p_district text,p_house_landmark text,p_contact_phone text,p_city text,p_posyandu_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if nullif(trim(p_city),'') is null then raise exception 'Isi kota atau kabupaten'; end if;
 result:=public.save_household(p_kk_number,p_head_name,p_head_nik,p_address_street,p_rt,p_rw,p_subdistrict,p_district,p_house_landmark,p_contact_phone,p_posyandu_id);
 update public.households set city=trim(p_city) where id=(result->>'household_id')::uuid and primary_owner_user_id=auth.uid();
 return result;
end $$;
revoke all on function public.save_household_address(text,text,text,text,text,text,text,text,text,text,text,uuid) from public,anon;
grant execute on function public.save_household_address(text,text,text,text,text,text,text,text,text,text,text,uuid) to authenticated;
