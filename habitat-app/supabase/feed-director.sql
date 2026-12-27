-- Private, owner-scoped Feed Director. No changes to existing Idea Bank.
create table public.feed_plans (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 name text not null check (char_length(name) between 1 and 100),
 items jsonb not null default '[]'::jsonb check(jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 250),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index feed_plans_owner_idx on public.feed_plans(owner_id);
alter table public.feed_plans enable row level security;
revoke all on public.feed_plans from anon, authenticated;
grant select,insert,update,delete on public.feed_plans to authenticated;
create policy feed_plan_read on public.feed_plans for select to authenticated using (owner_id=(select auth.uid()) and (select public.is_admin()));
create policy feed_plan_add on public.feed_plans for insert to authenticated with check (owner_id=(select auth.uid()) and (select public.is_admin()));
create policy feed_plan_edit on public.feed_plans for update to authenticated using (owner_id=(select auth.uid()) and (select public.is_admin())) with check (owner_id=(select auth.uid()) and (select public.is_admin()));
create policy feed_plan_delete on public.feed_plans for delete to authenticated using (owner_id=(select auth.uid()) and (select public.is_admin()));
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('feed-director-covers','feed-director-covers',false,8388608,array['image/jpeg','image/png','image/webp','image/gif']);
create policy feed_cover_read on storage.objects for select to authenticated using (bucket_id='feed-director-covers' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.is_admin()));
create policy feed_cover_add on storage.objects for insert to authenticated with check (bucket_id='feed-director-covers' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.is_admin()));
create policy feed_cover_delete on storage.objects for delete to authenticated using (bucket_id='feed-director-covers' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.is_admin()));
