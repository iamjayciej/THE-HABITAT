create table public.habitat_calendar_connections (
 owner_id uuid not null references auth.users(id) on delete cascade,
 slot text not null check (slot in ('personal','team')),
 google_email text not null,
 encrypted_refresh text not null,
 selected_calendars text[] not null default '{}',
 updated_at timestamptz not null default now(),
 primary key(owner_id,slot),
 unique(owner_id,google_email)
);
create table public.habitat_calendar_oauth_states (
 state_hash text primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 slot text not null check(slot in ('personal','team')),
 verifier text not null,
 expires_at timestamptz not null
);
alter table public.habitat_calendar_connections enable row level security;
alter table public.habitat_calendar_oauth_states enable row level security;
revoke all on public.habitat_calendar_connections, public.habitat_calendar_oauth_states from public,anon,authenticated;
grant select,insert,update,delete on public.habitat_calendar_connections, public.habitat_calendar_oauth_states to service_role;
