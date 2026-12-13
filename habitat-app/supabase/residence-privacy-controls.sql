create table public.residence_household_accounts (account_id uuid primary key references auth.users(id) on delete cascade);
alter table public.residence_household_accounts enable row level security;
revoke all on public.residence_household_accounts from public,anon,authenticated;
insert into public.residence_household_accounts(account_id) select distinct member_id from public.residence_space_members;
alter policy residence_shared_space_read on public.private_spaces using (exists(select 1 from public.residence_space_members m where m.space_id=private_spaces.id and m.member_id=(select auth.uid())));
alter policy residence_shared_record_access on public.private_space_records using (exists(select 1 from public.private_spaces s join public.residence_space_members m on m.space_id=s.id where s.id=private_space_records.space_id and m.member_id=(select auth.uid()))) with check (exists(select 1 from public.private_spaces s join public.residence_space_members m on m.space_id=s.id where s.id=private_space_records.space_id and m.member_id=(select auth.uid())));
create function public.residence_privacy_status() returns table(space_id uuid, title text, residence_area text, shared boolean)
language sql stable security definer set search_path='' as $$
 select s.id,s.title,s.residence_area,exists(select 1 from public.residence_space_members m where m.space_id=s.id and m.member_id<>s.owner_id)
 from public.private_spaces s where s.owner_id=(select auth.uid());
$$;
create function public.set_residence_privacy(p_space_id uuid,p_shared boolean) returns void
language plpgsql security definer set search_path='' as $$
declare caller uuid := auth.uid(); peer uuid;
begin
 if caller is null or p_shared is null or not exists(select 1 from public.private_spaces s where s.id=p_space_id and s.owner_id=caller) then raise exception 'Only the space owner may change privacy'; end if;
 if not exists(select 1 from public.residence_household_accounts where account_id=caller) then raise exception 'No household membership';end if;
 select account_id into strict peer from public.residence_household_accounts where account_id<>caller;
 if p_shared then insert into public.residence_space_members(space_id,member_id) values(p_space_id,peer) on conflict do nothing;
 else delete from public.residence_space_members where space_id=p_space_id and member_id=peer; end if;
end $$;
revoke all on function public.residence_privacy_status() from public,anon;
revoke all on function public.set_residence_privacy(uuid,boolean) from public,anon;
grant execute on function public.residence_privacy_status() to authenticated;
grant execute on function public.set_residence_privacy(uuid,boolean) to authenticated;