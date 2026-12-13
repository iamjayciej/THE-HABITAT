create table public.residence_space_members (
 space_id uuid not null references public.private_spaces(id) on delete cascade,
 member_id uuid not null references auth.users(id) on delete cascade,
 primary key(space_id,member_id)
);
alter table public.residence_space_members enable row level security;
revoke all on public.residence_space_members from public,anon,authenticated;
grant select on public.residence_space_members to authenticated;
create policy residence_members_read_own on public.residence_space_members for select to authenticated using (member_id=(select auth.uid()));
create unique index residence_shared_area_unique on public.private_spaces(residence_area) where residence_area in ('bayou-blend','home-management');
create policy residence_shared_space_read on public.private_spaces for select to authenticated using (residence_area in ('bayou-blend','home-management') and exists(select 1 from public.residence_space_members m where m.space_id=private_spaces.id and m.member_id=(select auth.uid())));
create policy residence_shared_record_access on public.private_space_records for all to authenticated using (exists(select 1 from public.private_spaces s join public.residence_space_members m on m.space_id=s.id where s.id=private_space_records.space_id and s.residence_area in ('bayou-blend','home-management') and m.member_id=(select auth.uid()))) with check (exists(select 1 from public.private_spaces s join public.residence_space_members m on m.space_id=s.id where s.id=private_space_records.space_id and s.residence_area in ('bayou-blend','home-management') and m.member_id=(select auth.uid())));

-- Provision approved member IDs and shared spaces separately; no personal identifiers in source control.
