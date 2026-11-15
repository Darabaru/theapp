drop policy if exists "Authenticated Avatar Upload" on storage.objects;
drop policy if exists "Authenticated Avatar Update" on storage.objects;
drop policy if exists "Authenticated Avatar Delete" on storage.objects;
drop policy if exists "Public Avatar Access" on storage.objects;

create policy "Owner Avatar Read" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owner Avatar Upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owner Avatar Update" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Owner Avatar Delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
