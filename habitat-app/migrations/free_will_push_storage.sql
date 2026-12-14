-- Private, dormant Web Push storage. No subscription RPC or sender is exposed.
create table habitat_engine.push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique check (char_length(endpoint) between 12 and 2048 and endpoint like 'https://%'),
 p256dh text not null check (char_length(p256dh) between 40 and 160),
 auth_secret text not null check (char_length(auth_secret) between 16 and 64),
 device_kind text not null check (device_kind in ('mobile','desktop')),
 consented_at timestamptz not null,
 expires_at timestamptz,
 revoked_at timestamptz,
 created_at timestamptz not null default now(),
 unique(id,owner_id)
);
create index push_subscriptions_owner_idx on habitat_engine.push_subscriptions(owner_id);
create index push_subscriptions_expiry_idx on habitat_engine.push_subscriptions(expires_at) where expires_at is not null;
create table habitat_engine.push_delivery_receipts (
 subscription_id uuid not null,
 owner_id uuid not null,
 delivery_key text not null check(char_length(delivery_key) between 1 and 160),
 state text not null default 'queued' check(state in ('queued','sending','sent','failed','cancelled')),
 attempts integer not null default 0 check(attempts>=0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key(subscription_id,delivery_key),
 foreign key(subscription_id,owner_id) references habitat_engine.push_subscriptions(id,owner_id) on delete cascade
);
alter table habitat_engine.push_subscriptions enable row level security;
alter table habitat_engine.push_delivery_receipts enable row level security;
revoke all on habitat_engine.push_subscriptions,habitat_engine.push_delivery_receipts from public,anon,authenticated;
create function habitat_engine.prune_push_subscriptions() returns integer language sql security invoker set search_path='' as $$
with expired as (
 select id from habitat_engine.push_subscriptions where revoked_at is not null or expires_at<=now() order by created_at limit 100 for update skip locked
), removed as (
 delete from habitat_engine.push_subscriptions s using expired where s.id=expired.id returning s.id
) select count(*)::integer from removed;
$$;
revoke execute on function habitat_engine.prune_push_subscriptions() from public,anon,authenticated;
-- Keep this worker dormant for delivery; only prune expired/revoked registrations.
select cron.schedule('habitat-free-will-push-cleanup','17 * * * *','select habitat_engine.prune_push_subscriptions();');
