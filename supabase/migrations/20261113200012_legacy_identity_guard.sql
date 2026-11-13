create function private.capture_legacy_identity() returns trigger
language plpgsql security definer set search_path='' as $$
declare fields text[]:=array['nik','kk_number','birth_place','birth_date','gender','religion','blood_type','marital_status','occupation','address_ktp'];
 incoming jsonb; current_data jsonb; secret_value text;
begin
 if not coalesce(new.raw_user_meta_data ?| fields,false) then return new; end if;
 select secret into strict secret_value from private.identity_key;
 select jsonb_object_agg(key,value) into incoming from jsonb_each(new.raw_user_meta_data) where key=any(fields);
 select extensions.pgp_sym_decrypt(payload,secret_value)::jsonb into current_data from private.identity_profiles where user_id=new.id for update;
 insert into private.identity_profiles(user_id,payload) values(new.id,
 extensions.pgp_sym_encrypt((coalesce(current_data,'{}'::jsonb)||incoming)::text,secret_value,'cipher-algo=aes256'))
 on conflict(user_id) do update set payload=excluded.payload,updated_at=now();
 new.raw_user_meta_data:=new.raw_user_meta_data-fields;
 return new;
end $$;
revoke all on function private.capture_legacy_identity() from public,anon,authenticated;
create trigger protect_identity_metadata before update of raw_user_meta_data on auth.users
for each row execute function private.capture_legacy_identity();
