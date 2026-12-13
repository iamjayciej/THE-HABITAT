-- Attachments use record-id/unique-filename. Access follows record RLS.
alter policy habitat_private_owner_guard on storage.objects
using (bucket_id <> 'habitat-private' or ((select auth.uid()) is not null and array_length(storage.foldername(name),1)=1 and exists(select 1 from public.private_space_records r where r.id::text=(storage.foldername(name))[1])))
with check (bucket_id <> 'habitat-private' or ((select auth.uid()) is not null and array_length(storage.foldername(name),1)=1 and exists(select 1 from public.private_space_records r where r.id::text=(storage.foldername(name))[1])));
alter policy habitat_private_owner_access on storage.objects
using (bucket_id='habitat-private' and array_length(storage.foldername(name),1)=1 and exists(select 1 from public.private_space_records r where r.id::text=(storage.foldername(name))[1]))
with check (bucket_id='habitat-private' and array_length(storage.foldername(name),1)=1 and exists(select 1 from public.private_space_records r where r.id::text=(storage.foldername(name))[1]));
update storage.buckets set file_size_limit=20971520 where id='habitat-private';
create function public.prevent_record_delete_with_attachments() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from storage.objects o where o.bucket_id='habitat-private' and (storage.foldername(o.name))[1]=old.id::text) then raise exception 'Remove record attachments before deleting the record'; end if;
 return old;
end $$;
revoke all on function public.prevent_record_delete_with_attachments() from public,anon,authenticated;
create trigger private_record_attachment_guard before delete on public.private_space_records for each row execute function public.prevent_record_delete_with_attachments();