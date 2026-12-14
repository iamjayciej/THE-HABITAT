-- pg_net is platform-owned and its default grants cannot be changed by project postgres.
-- Never place a persistent credential in its request queue: use an expiring single-use capability.
create table habitat_engine.push_worker_invocations (
 token_hash bytea primary key,
 expires_at timestamptz not null
);
alter table habitat_engine.push_worker_invocations enable row level security;
revoke all on habitat_engine.push_worker_invocations from public,anon,authenticated;
create or replace function public.habitat_push_worker_auth(p_token text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if coalesce(p_token,'') !~ '^[a-f0-9]{64}$' then return false; end if;
 delete from habitat_engine.push_worker_invocations where token_hash=extensions.digest(p_token,'sha256') and expires_at>now();
 return found;
end $$;
create or replace function habitat_engine.invoke_push_worker() returns bigint language plpgsql security invoker set search_path='' as $$
declare t text:=encode(extensions.gen_random_bytes(32),'hex'); req bigint;
begin
 delete from habitat_engine.push_worker_invocations where expires_at<=now();
 insert into habitat_engine.push_worker_invocations(token_hash,expires_at) values(extensions.digest(t,'sha256'),now()+interval '90 seconds');
 req:=net.http_post(url:='https://eeliekmwsktfoesuquwv.supabase.co/functions/v1/habitat-free-will-push',headers:=jsonb_build_object('Content-Type','application/json','x-habitat-worker',t),body:='{"action":"worker"}'::jsonb,timeout_milliseconds:=60000);
 return req;
end $$;
delete from vault.secrets where name='habitat_free_will_worker_token';
