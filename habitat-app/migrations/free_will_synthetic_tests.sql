-- Run separately in an administrative SQL session; each block rolls back.
begin;
do $$
declare a uuid; b uuid; w uuid; r uuid; i uuid; j uuid; k uuid; m uuid; d jsonb; n integer;
begin
select id into a from public.profiles where role='admin' order by id limit 1;
select id into b from public.profiles where role='admin' and id<>a order by id limit 1;
if a is null or b is null then raise exception 'Two admin accounts required'; end if;
insert into habitat_engine.workflows(owner_id,kind,title,enabled,daily_time,timezone) values(a,'ritual_reminder','Synthetic lifecycle test',true,'07:00','America/Chicago') returning id into w;
insert into habitat_engine.runs(workflow_id,owner_id,due_at,status) values(w,a,now()-interval '1 minute','succeeded') returning id into r;
insert into habitat_engine.inbox(run_id) values(r) returning id into i;
insert into habitat_engine.runs(workflow_id,owner_id,due_at,status) values(w,a,now()-interval '2 minute','succeeded') returning id into r;
insert into habitat_engine.inbox(run_id) values(r) returning id into j;
insert into habitat_engine.runs(workflow_id,owner_id,due_at,status) values(w,a,now()-interval '3 minute','succeeded') returning id into r;
insert into habitat_engine.inbox(run_id) values(r) returning id into k;
insert into habitat_engine.runs(workflow_id,owner_id,due_at,status) values(w,a,now()-interval '4 minute','succeeded') returning id into r;
insert into habitat_engine.inbox(run_id) values(r) returning id into m;
perform set_config('request.jwt.claim.sub',a::text,true);
execute 'set local role authenticated';
if not public.free_will_respond(i,'started') or public.free_will_respond(i,'started') then raise exception 'Start failed'; end if;
d:=public.free_will_list();
if not exists(select 1 from jsonb_array_elements(d->'active') x where x->>'id'=i::text and x->>'started_at' is not null) then raise exception 'Active persistence failed'; end if;
perform set_config('request.jwt.claim.sub',b::text,true);
if public.free_will_finish(i,false) or public.free_will_respond(j,'done') or exists(select 1 from jsonb_array_elements(public.free_will_list()->'active') x where x->>'id'=i::text) then raise exception 'Cross-owner access'; end if;
perform set_config('request.jwt.claim.sub',a::text,true);
perform pg_sleep(1.1);
if not public.free_will_finish(i,false) or public.free_will_finish(i,false) then raise exception 'Finish failed'; end if;
if not public.free_will_respond(j,'done') or not public.free_will_respond(k,'snoozed') or not public.free_will_respond(m,'skipped') then raise exception 'Response failed'; end if;
d:=public.free_will_list();
if not exists(select 1 from jsonb_array_elements(d->'history') x where x->>'id'=i::text and (x->>'elapsed_seconds')::int>=1) then raise exception 'Elapsed failed'; end if;
if not exists(select 1 from jsonb_array_elements(d->'history') x where x->>'id'=j::text and x->>'elapsed_seconds' is null and x->>'completed_at' is not null) then raise exception 'Untimed done failed'; end if;
if not public.free_will_preferences('digest','America/Chicago','22:00','07:00','08:00',true,false) or public.free_will_list()->'preferences'->>'mode'<>'digest' then raise exception 'Preferences failed'; end if;
execute 'reset role';
if (select count(*) from habitat_engine.runs where workflow_id=w and status='queued')<>1 then raise exception 'Snooze duplicate'; end if;
if has_schema_privilege('authenticated','habitat_engine','USAGE') or has_function_privilege('anon','public.free_will_finish(uuid,boolean)','EXECUTE') or has_function_privilege('anon','public.free_will_preferences(text,text,time,time,time,boolean,boolean)','EXECUTE') then raise exception 'Grant leakage'; end if;
end $$;
rollback;
begin;
do $$
declare a uuid; b uuid; s uuid; n integer;
begin
if exists(select 1 from habitat_engine.push_subscriptions) then raise exception 'Do not run cleanup test against real subscriptions'; end if;
select id into a from public.profiles where role='admin' order by id limit 1;
select id into b from public.profiles where role='admin' and id<>a order by id limit 1;
insert into habitat_engine.push_subscriptions(owner_id,endpoint,p256dh,auth_secret,device_kind,consented_at,expires_at) values(a,'https://example.invalid/synthetic-push-test',repeat('x',80),repeat('y',22),'mobile',now(),now()-interval '1 hour') returning id into s;
insert into habitat_engine.push_delivery_receipts(subscription_id,owner_id,delivery_key) values(s,a,'synthetic-event');
begin insert into habitat_engine.push_delivery_receipts(subscription_id,owner_id,delivery_key) values(s,a,'synthetic-event'); raise exception 'Duplicate accepted'; exception when unique_violation then null; end;
begin insert into habitat_engine.push_delivery_receipts(subscription_id,owner_id,delivery_key) values(s,b,'synthetic-other-owner'); raise exception 'Cross-owner receipt accepted'; exception when foreign_key_violation then null; end;
if has_table_privilege('authenticated','habitat_engine.push_subscriptions','SELECT') or has_table_privilege('anon','habitat_engine.push_subscriptions','SELECT') or has_function_privilege('authenticated','habitat_engine.prune_push_subscriptions()','EXECUTE') then raise exception 'Grant leakage'; end if;
n:=habitat_engine.prune_push_subscriptions();
if n<>1 or exists(select 1 from habitat_engine.push_delivery_receipts where subscription_id=s) then raise exception 'Pruning failed'; end if;
end $$;
rollback;
