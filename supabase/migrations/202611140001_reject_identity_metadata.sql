create or replace function private.capture_legacy_identity() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if coalesce(new.raw_user_meta_data ?| array['nik','kk_number','birth_place','birth_date','gender','religion','blood_type','marital_status','occupation','address_ktp'],false) then
  raise exception 'Gunakan formulir identitas terbaru' using errcode='42501';
 end if;
 return new;
end $$;
