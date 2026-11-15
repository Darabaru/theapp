-- Family photos are downloaded with the caller's session. Do not permit signed URL creation.
drop policy "Family reads private media" on storage.objects;
create policy "Family reads private media" on storage.objects for select to authenticated
  using (bucket_id='family-media'
    and storage.allow_only_operation('object.get_authenticated')
    and public.family_media_access(name,'read'));
