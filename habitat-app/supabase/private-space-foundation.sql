-- Applied migrations: remove_unneeded_client_truncate_privilege, owner_only_private_space_foundation.
revoke truncate on all tables in schema public from anon, authenticated, public;
create table public.private_spaces (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 title text not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.private_space_records (
 id uuid primary key default gen_random_uuid(),
 space_id uuid not null references public.private_spaces(id) on delete cascade,
 title text not null,
 content jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index private_spaces_owner_idx on public.private_spaces(owner_id);
create index private_space_records_space_idx on public.private_space_records(space_id);
alter table public.private_spaces enable row level security;
alter table public.private_space_records enable row level security;
revoke all on public.private_spaces,public.private_space_records from anon,authenticated,public;
grant select,insert,update,delete on public.private_spaces,public.private_space_records to authenticated;
create policy private_spaces_owner_all on public.private_spaces for all to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy private_space_records_owner_all on public.private_space_records for all to authenticated using (exists(select 1 from public.private_spaces s where s.id=space_id and s.owner_id=(select auth.uid()))) with check (exists(select 1 from public.private_spaces s where s.id=space_id and s.owner_id=(select auth.uid())));

