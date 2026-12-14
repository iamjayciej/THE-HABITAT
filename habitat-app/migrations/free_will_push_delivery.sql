-- Consent and delivery APIs. Browser can never read stored endpoint/key material.
alter table habitat_engine.push_delivery_receipts add column retry_at timestamptz;
create index push_receipt_retry_idx on habitat_engine.push_delivery_receipts(state,retry_at);
create index push_inbox_created_idx on habitat_engine.inbox(created_at) where response is null;

create function habitat_engine.push_endpoint_ok(p text) returns boolean language sql immutable set search_path='' as $$
select coalesce(char_length(p)<=2048 and p ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)/[A-Za-z0-9_./%~+=:-]+$',false);
$$;
revoke all on function habitat_engine.push_endpoint_ok(text) from public,anon,authenticated;

create function public.free_will_push_register(p_endpoint text,p_p256dh text,p_auth text,p_kind text,p_expiry timestamptz) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_owner uuid:=auth.uid();
begin
 if v_owner is null or not public.is_member() then raise exception 'Not authorized'; end if;
 if not habitat_engine.push_endpoint_ok(p_endpoint) or coalesce(p_p256dh,'') !~ '^B[A-Za-z0-9_-]{86}$' or coalesce(p_auth,'') !~ '^[A-Za-z0-9_-]{22}$' or p_kind is null or p_kind not in ('mobile','desktop') or (p_expiry is not null and p_expiry<=now()) then raise exception 'Invalid subscription'; end if;
 if not exists(select 1 from habitat_engine.notification_preferences p where p.owner_id=v_owner and p.mode<>'off' and case p_kind when 'mobile' then p.mobile else p.desktop end) then raise exception 'Save enabled delivery preferences first'; end if;
 -- Serialize against account subscription limit; never transfer an endpoint to another owner.
 perform pg_advisory_xact_lock(hashtextextended(v_owner::text,92));
 if (select count(*) from habitat_engine.push_subscriptions s where s.owner_id=v_owner and s.revoked_at is null and (s.expires_at is null or s.expires_at>now()) and s.endpoint<>p_endpoint)>=10 then raise exception 'Device limit reached'; end if;
 insert into habitat_engine.push_subscriptions(owner_id,endpoint,p256dh,auth_secret,device_kind,consented_at,expires_at)
 values(v_owner,p_endpoint,p_p256dh,p_auth,p_kind,now(),p_expiry)
 on conflict(endpoint) do update set p256dh=excluded.p256dh,auth_secret=excluded.auth_secret,device_kind=excluded.device_kind,expires_at=excluded.expires_at,consented_at=case when push_subscriptions.revoked_at is not null then now() else push_subscriptions.consented_at end,revoked_at=null
 where push_subscriptions.owner_id=v_owner returning id into v_id;
 if v_id is null then raise exception 'Subscription already associated with another account'; end if;
 return v_id;
end $$;
create function public.free_will_push_revoke(p_endpoint text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_member() then raise exception 'Not authorized'; end if;
 update habitat_engine.push_subscriptions set revoked_at=now() where owner_id=auth.uid() and endpoint=p_endpoint and revoked_at is null;
 return found;
end $$;
create function public.free_will_push_status(p_endpoint text) returns boolean language sql security definer set search_path='' as $$
select auth.uid() is not null and public.is_member() and exists(select 1 from habitat_engine.push_subscriptions s where s.owner_id=auth.uid() and endpoint=p_endpoint and revoked_at is null and (expires_at is null or expires_at>now()));
$$;
revoke all on function public.free_will_push_register(text,text,text,text,timestamptz),public.free_will_push_revoke(text),public.free_will_push_status(text) from public,anon,authenticated;
grant execute on function public.free_will_push_register(text,text,text,text,timestamptz),public.free_will_push_revoke(text),public.free_will_push_status(text) to authenticated;

-- Persistent VAPID keys and worker authentication are only available to the trusted Edge role.
create function public.habitat_push_keys(p_candidate jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare v jsonb;
begin
 perform pg_advisory_xact_lock(926141);
 select decrypted_secret::jsonb into v from vault.decrypted_secrets where name='habitat_free_will_vapid';
 if v is null and p_candidate is not null then
  if coalesce(p_candidate->>'publicKey','') !~ '^B[A-Za-z0-9_-]{86}$' or coalesce(p_candidate->>'privateKey','') !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'Invalid keys'; end if;
  perform vault.create_secret(p_candidate::text,'habitat_free_will_vapid','Free Will Web Push VAPID key pair');
  v:=p_candidate;
 end if;
 return v;
end $$;
create function public.habitat_push_worker_auth(p_token text) returns boolean language sql security definer set search_path='' as $$
select coalesce(length(p_token)=64 and exists(select 1 from vault.decrypted_secrets where name='habitat_free_will_worker_token' and decrypted_secret=p_token),false);
$$;
revoke all on function public.habitat_push_keys(jsonb),public.habitat_push_worker_auth(text) from public,anon,authenticated;
grant execute on function public.habitat_push_keys(jsonb),public.habitat_push_worker_auth(text) to service_role;
do $$begin
 if not exists(select 1 from vault.secrets where name='habitat_free_will_worker_token') then
  perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'habitat_free_will_worker_token','Free Will scheduler authentication');
 end if;
end$$;

-- A preference-aware view is internal only; never accessible by the browser.
create view habitat_engine.push_eligible with (security_invoker=true) as
select s.id subscription_id,s.owner_id,s.endpoint,s.p256dh,s.auth_secret,
 case p.mode when 'instant' then 'inbox:'||i.id::text else 'digest:'||(now() at time zone p.timezone)::date::text end delivery_key, i.created_at
from habitat_engine.push_subscriptions s
join habitat_engine.notification_preferences p on p.owner_id=s.owner_id
join public.profiles pr on pr.id=s.owner_id and pr.role in ('admin','team')
join habitat_engine.runs r on r.owner_id=s.owner_id
join habitat_engine.inbox i on i.run_id=r.id
join habitat_engine.workflows w on w.id=r.workflow_id and w.enabled
where s.revoked_at is null and (s.expires_at is null or s.expires_at>now()) and p.mode in ('instant','digest')
and case s.device_kind when 'mobile' then p.mobile else p.desktop end
and i.response is null and i.created_at>=s.consented_at and i.created_at>=now()-interval '24 hours'
and (p.quiet_start is null or not case when p.quiet_start<p.quiet_end then (now() at time zone p.timezone)::time>=p.quiet_start and (now() at time zone p.timezone)::time<p.quiet_end else (now() at time zone p.timezone)::time>=p.quiet_start or (now() at time zone p.timezone)::time<p.quiet_end end)
and (p.mode='instant' or (now() at time zone p.timezone)::time>=p.digest_time);
revoke all on habitat_engine.push_eligible from public,anon,authenticated;

create function public.habitat_push_claim(p_limit integer default 10) returns table(subscription_id uuid,delivery_key text,endpoint text,p256dh text,auth_secret text,attempt integer) language plpgsql security definer set search_path='' as $$
begin
 -- Ambiguous interrupted sends are not retried, preventing repeat external delivery.
 update habitat_engine.push_delivery_receipts d set state='cancelled',updated_at=now() where d.state='sending' and d.updated_at<now()-interval '10 minutes';
 return query with candidates as (
  select e.subscription_id,e.owner_id,e.delivery_key,min(e.created_at) first_at from habitat_engine.push_eligible e
  left join habitat_engine.push_delivery_receipts d on d.subscription_id=e.subscription_id and d.delivery_key=e.delivery_key
  where d.subscription_id is null or (d.state='failed' and d.attempts<3 and d.retry_at<=now())
  group by e.subscription_id,e.owner_id,e.delivery_key order by min(e.created_at) limit least(greatest(coalesce(p_limit,10),1),20)
 ), claimed as (
  insert into habitat_engine.push_delivery_receipts as d(subscription_id,owner_id,delivery_key,state,attempts,updated_at)
  select c.subscription_id,c.owner_id,c.delivery_key,'sending',1,now() from candidates c
  on conflict on constraint push_delivery_receipts_pkey do update set state='sending',attempts=d.attempts+1,updated_at=now(),retry_at=null
  where d.state='failed' and d.attempts<3 and d.retry_at<=now()
  returning d.subscription_id,d.delivery_key,d.attempts
 ) select c.subscription_id,c.delivery_key,s.endpoint,s.p256dh,s.auth_secret,c.attempts from claimed c join habitat_engine.push_subscriptions s on s.id=c.subscription_id;
end $$;
create function public.habitat_push_validate(p_subscription uuid,p_delivery text,p_attempt integer) returns boolean language sql security definer set search_path='' as $$
select exists(select 1 from habitat_engine.push_eligible e join habitat_engine.push_delivery_receipts d on d.subscription_id=e.subscription_id and d.delivery_key=e.delivery_key where e.subscription_id=p_subscription and e.delivery_key=p_delivery and d.state='sending' and d.attempts=p_attempt);
$$;
create function public.habitat_push_finish(p_subscription uuid,p_delivery text,p_attempt integer,p_result text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if p_result is null or p_result not in ('sent','retry','failed','gone','cancelled') then raise exception 'Invalid result'; end if;
 update habitat_engine.push_delivery_receipts d set state=case when p_result='sent' then 'sent' when p_result in ('retry','failed','gone') then 'failed' else 'cancelled' end,
 retry_at=case when p_result='retry' and d.attempts<3 then now()+(d.attempts*interval '5 minutes') else null end,updated_at=now()
 where d.subscription_id=p_subscription and d.delivery_key=p_delivery and d.attempts=p_attempt and d.state='sending';
 if not found then return false; end if;
 if p_result='gone' then update habitat_engine.push_subscriptions s set revoked_at=now() where s.id=p_subscription; end if;
 return true;
end $$;
revoke all on function public.habitat_push_claim(integer),public.habitat_push_validate(uuid,text,integer),public.habitat_push_finish(uuid,text,integer,text) from public,anon,authenticated;
grant execute on function public.habitat_push_claim(integer),public.habitat_push_validate(uuid,text,integer),public.habitat_push_finish(uuid,text,integer,text) to service_role;
