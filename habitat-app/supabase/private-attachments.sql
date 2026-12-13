-- Private attachment bucket; existing covers bucket is untouched.
insert into storage.buckets (id,name,public) values ('habitat-private','habitat-private',false);
-- Path format: authenticated-user-id / attachment filename (or nested folders).
create policy habitat_private_owner_guard on storage.objects as restrictive for all to public
using (bucket_id <> 'habitat-private' or ((select auth.uid()) is not null and (storage.foldername(name))[1] = (select auth.uid())::text))
with check (bucket_id <> 'habitat-private' or ((select auth.uid()) is not null and (storage.foldername(name))[1] = (select auth.uid())::text));
create policy habitat_private_owner_access on storage.objects for all to authenticated
using (bucket_id = 'habitat-private' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'habitat-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
