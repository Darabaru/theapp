-- Apply in the same transaction as the triggers and RPC changes for the pilot.
update public.households set kk_number=kk_number, head_nik=head_nik
 where (kk_number is not null and kk_cipher is null) or (head_nik is not null and head_nik_cipher is null);
update public.household_members set nik=nik where nik is not null and nik_cipher is null;
do $$ begin
 if exists(select from public.households where kk_number is distinct from private.family_mask(private.family_open(kk_cipher)) or head_nik is distinct from private.family_mask(private.family_open(head_nik_cipher)))
 or exists(select from public.household_members where nik is distinct from private.family_mask(private.family_open(nik_cipher)) or nik_lookup is distinct from private.family_lookup(private.family_open(nik_cipher))) then
  raise exception 'Verifikasi enkripsi keluarga gagal';
 end if;
end $$;
