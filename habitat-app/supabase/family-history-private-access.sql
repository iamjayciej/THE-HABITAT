-- Family History private-access hardening.
--
-- Prerequisites: private-space-foundation.sql, residence-private-area-links.sql,
-- residence-shared-membership.sql, residence-privacy-controls.sql, and the
-- private attachment bucket/policies have already been applied.
--
-- Access model:
--   * A space owner has full CRUD on their spaces, records, and record
--     attachments.
--   * A household member named in residence_space_members may SELECT a shared
--     space, its records, and its record attachments.
--   * A household member may INSERT, UPDATE, and DELETE records and record
--     attachments only in the collaborative bayou-blend and home-management
--     areas. Sharing health-wellness, heirloom, or personal-routines never
--     grants member write access.
--   * Record attachments use the existing record-id/filename path shape.
--
-- This migration intentionally does not drop or replace the restrictive
-- habitat_private_owner_guard storage policy. The live guard may contain an
-- owner-specific exception for the private Body Explorer atlas path, and that
-- account-specific policy is not represented in public source. Retain that
-- owner-specific atlas policy and guard exception. Do not broaden atlas access
-- to all authenticated users. Before applying, verify that the retained guard
-- permits record-id attachment paths and only the enrolled owner for atlas
-- objects. If the retained guard is still the older record-only version, atlas
-- reads remain blocked until its owner-specific exception is restored; this
-- migration does not silently weaken or guess that exception.
--
-- No personal data, account identifiers, or record identifiers are included.

begin;

insert into storage.buckets (id, name, public)
values ('habitat-private', 'habitat-private', false)
on conflict (id) do update set public = false;

alter table public.private_spaces enable row level security;
alter table public.private_space_records enable row level security;
alter table public.residence_space_members enable row level security;

revoke all on public.private_spaces, public.private_space_records
  from public, anon;
grant select, insert, update, delete
  on public.private_spaces, public.private_space_records
  to authenticated;

revoke all on public.residence_space_members from public, anon, authenticated;
grant select on public.residence_space_members to authenticated;

-- Private spaces: owner CRUD plus member SELECT for explicitly shared spaces.
drop policy if exists private_spaces_owner_all on public.private_spaces;
create policy private_spaces_owner_all
  on public.private_spaces
  for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists residence_shared_space_read on public.private_spaces;
create policy residence_shared_space_read
  on public.private_spaces
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.residence_space_members m
      where m.space_id = private_spaces.id
        and m.member_id = (select auth.uid())
    )
  );

-- Membership rows remain visible only to the member they name.
drop policy if exists residence_members_read_own
  on public.residence_space_members;
create policy residence_members_read_own
  on public.residence_space_members
  for select
  to authenticated
  using (member_id = (select auth.uid()));

-- Records: replace the former shared all-operations policy with explicit
-- read and collaborative-write policies.
drop policy if exists private_space_records_owner_all
  on public.private_space_records;
create policy private_space_records_owner_all
  on public.private_space_records
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.private_spaces s
      where s.id = private_space_records.space_id
        and s.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.private_spaces s
      where s.id = private_space_records.space_id
        and s.owner_id = (select auth.uid())
    )
  );

drop policy if exists residence_shared_record_access
  on public.private_space_records;
drop policy if exists residence_shared_record_read
  on public.private_space_records;
drop policy if exists residence_collaborative_record_insert
  on public.private_space_records;
drop policy if exists residence_collaborative_record_update
  on public.private_space_records;
drop policy if exists residence_collaborative_record_delete
  on public.private_space_records;

create policy residence_shared_record_read
  on public.private_space_records
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.private_spaces s
      join public.residence_space_members m
        on m.space_id = s.id
      where s.id = private_space_records.space_id
        and m.member_id = (select auth.uid())
    )
  );

create policy residence_collaborative_record_insert
  on public.private_space_records
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.private_spaces s
      join public.residence_space_members m
        on m.space_id = s.id
      where s.id = private_space_records.space_id
        and s.residence_area in ('bayou-blend', 'home-management')
        and m.member_id = (select auth.uid())
    )
  );

create policy residence_collaborative_record_update
  on public.private_space_records
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.private_spaces s
      join public.residence_space_members m
        on m.space_id = s.id
      where s.id = private_space_records.space_id
        and s.residence_area in ('bayou-blend', 'home-management')
        and m.member_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.private_spaces s
      join public.residence_space_members m
        on m.space_id = s.id
      where s.id = private_space_records.space_id
        and s.residence_area in ('bayou-blend', 'home-management')
        and m.member_id = (select auth.uid())
    )
  );

create policy residence_collaborative_record_delete
  on public.private_space_records
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.private_spaces s
      join public.residence_space_members m
        on m.space_id = s.id
      where s.id = private_space_records.space_id
        and s.residence_area in ('bayou-blend', 'home-management')
        and m.member_id = (select auth.uid())
    )
  );

-- Record attachments: replace the former all-operations record policy with
-- operation-specific policies. SELECT follows record visibility. Writes
-- require record ownership or collaborative-area membership.
drop policy if exists habitat_private_owner_access on storage.objects;
drop policy if exists habitat_private_record_select on storage.objects;
drop policy if exists habitat_private_record_insert on storage.objects;
drop policy if exists habitat_private_record_update on storage.objects;
drop policy if exists habitat_private_record_delete on storage.objects;

create policy habitat_private_record_select
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'habitat-private'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1
      from public.private_space_records r
      where r.id::text = (storage.foldername(name))[1]
    )
  );

create policy habitat_private_record_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'habitat-private'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1
      from public.private_space_records r
      join public.private_spaces s
        on s.id = r.space_id
      where r.id::text = (storage.foldername(name))[1]
        and (
          s.owner_id = (select auth.uid())
          or (
            s.residence_area in ('bayou-blend', 'home-management')
            and exists (
              select 1
              from public.residence_space_members m
              where m.space_id = s.id
                and m.member_id = (select auth.uid())
            )
          )
        )
    )
  );

create policy habitat_private_record_update
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'habitat-private'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1
      from public.private_space_records r
      join public.private_spaces s
        on s.id = r.space_id
      where r.id::text = (storage.foldername(name))[1]
        and (
          s.owner_id = (select auth.uid())
          or (
            s.residence_area in ('bayou-blend', 'home-management')
            and exists (
              select 1
              from public.residence_space_members m
              where m.space_id = s.id
                and m.member_id = (select auth.uid())
            )
          )
        )
    )
  )
  with check (
    bucket_id = 'habitat-private'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1
      from public.private_space_records r
      join public.private_spaces s
        on s.id = r.space_id
      where r.id::text = (storage.foldername(name))[1]
        and (
          s.owner_id = (select auth.uid())
          or (
            s.residence_area in ('bayou-blend', 'home-management')
            and exists (
              select 1
              from public.residence_space_members m
              where m.space_id = s.id
                and m.member_id = (select auth.uid())
            )
          )
        )
    )
  );

create policy habitat_private_record_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'habitat-private'
    and array_length(storage.foldername(name), 1) = 1
    and exists (
      select 1
      from public.private_space_records r
      join public.private_spaces s
        on s.id = r.space_id
      where r.id::text = (storage.foldername(name))[1]
        and (
          s.owner_id = (select auth.uid())
          or (
            s.residence_area in ('bayou-blend', 'home-management')
            and exists (
              select 1
              from public.residence_space_members m
              where m.space_id = s.id
                and m.member_id = (select auth.uid())
            )
          )
        )
    )
  );

commit;
