alter table habitat_engine.inbox add column started_at timestamptz, add column completed_at timestamptz, add column abandoned_at timestamptz;
alter table habitat_engine.inbox add constraint inbox_session_valid check (
 (started_at is null or (response='started' and started_at=responded_at)) and
 (completed_at is null or (response in ('started','done') and completed_at>=coalesce(started_at,responded_at))) and
 (abandoned_at is null or (response='started' and completed_at is null and abandoned_at>=responded_at))
);
create index runs_owner_due_idx on habitat_engine.runs(owner_id,due_at desc);
create index workflows_owner_idx on habitat_engine.workflows(owner_id);
create table habitat_engine.notification_preferences(
 owner_id uuid primary key references auth.users(id) on delete cascade,
 mode text not null default 'off' check(mode in ('instant','digest','off')),
 timezone text not null default 'America/Chicago',
 quiet_start time, quiet_end time, digest_time time not null default '08:00',
 mobile boolean not null default false, desktop boolean not null default false,
 check ((quiet_start is null and quiet_end is null) or (quiet_start is not null and quiet_end is not null and quiet_start<>quiet_end))
);
alter table habitat_engine.notification_preferences enable row level security;
revoke all on habitat_engine.notification_preferences from public,anon,authenticated;
create or replace function public.free_will_respond(p_id uuid,p_response text) returns boolean language plpgsql security definer set search_path='' as $$
declare r record; t timestamptz;
begin
if auth.uid() is null or not public.is_member() or p_response is null or p_response not in ('started','done','snoozed','skipped') then raise exception 'Invalid response'; end if;
select i.id,w.id as wid,w.enabled into r from habitat_engine.inbox i join habitat_engine.runs q on q.id=i.run_id join habitat_engine.workflows w on w.id=q.workflow_id where i.id=p_id and q.owner_id=auth.uid() and i.response is null for update of i,w;
if not found or not r.enabled then return false; end if;
t:=clock_timestamp();
update habitat_engine.inbox set response=p_response,responded_at=t,started_at=case when p_response='started' then t end,completed_at=case when p_response='done' then t end where id=p_id;
if p_response='snoozed' then insert into habitat_engine.runs(workflow_id,owner_id,due_at) values(r.wid,auth.uid(),t+interval '30 minutes') on conflict do nothing; end if;
return true;
end $$;
create function public.free_will_finish(p_id uuid,p_abandon boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null or not public.is_member() or p_abandon is null then raise exception 'Not authorized'; end if;
update habitat_engine.inbox i set completed_at=case when not p_abandon then greatest(clock_timestamp(),i.responded_at) end,abandoned_at=case when p_abandon then greatest(clock_timestamp(),i.responded_at) end
from habitat_engine.runs r where r.id=i.run_id and r.owner_id=auth.uid() and i.id=p_id and i.response='started' and i.completed_at is null and i.abandoned_at is null;
return found;
end $$;
create function public.free_will_preferences(p_mode text,p_timezone text,p_quiet_start time,p_quiet_end time,p_digest_time time,p_mobile boolean,p_desktop boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null or not public.is_member() then raise exception 'Not authorized'; end if;
if not exists(select 1 from pg_catalog.pg_timezone_names where name=p_timezone) then raise exception 'Invalid timezone'; end if;
insert into habitat_engine.notification_preferences(owner_id,mode,timezone,quiet_start,quiet_end,digest_time,mobile,desktop) values(auth.uid(),p_mode,p_timezone,p_quiet_start,p_quiet_end,p_digest_time,p_mobile,p_desktop)
on conflict(owner_id) do update set mode=excluded.mode,timezone=excluded.timezone,quiet_start=excluded.quiet_start,quiet_end=excluded.quiet_end,digest_time=excluded.digest_time,mobile=excluded.mobile,desktop=excluded.desktop;
return true;
end $$;
create or replace function public.free_will_list() returns jsonb language sql security definer set search_path='' as $$
select jsonb_build_object(
'workflows',coalesce((select jsonb_agg(to_jsonb(w)-'owner_id') from (select * from habitat_engine.workflows where owner_id=auth.uid() order by created_at desc limit 200) w),'[]'::jsonb),
'inbox',coalesce((select jsonb_agg(to_jsonb(x)) from (select i.id,w.title,i.created_at,i.response,r.due_at from habitat_engine.inbox i join habitat_engine.runs r on r.id=i.run_id join habitat_engine.workflows w on w.id=r.workflow_id where r.owner_id=auth.uid() and i.response is null and w.enabled order by i.created_at desc limit 100)x),'[]'::jsonb),
'active',coalesce((select jsonb_agg(to_jsonb(x)) from (select i.id,w.title,i.started_at,i.responded_at from habitat_engine.inbox i join habitat_engine.runs r on r.id=i.run_id join habitat_engine.workflows w on w.id=r.workflow_id where r.owner_id=auth.uid() and i.response='started' and i.completed_at is null and i.abandoned_at is null order by i.responded_at asc limit 100)x),'[]'::jsonb),
'history',coalesce((select jsonb_agg(to_jsonb(x)) from (select i.id,w.title,i.response,i.responded_at,i.started_at,i.completed_at,i.abandoned_at,case when i.started_at is not null and i.completed_at is not null then floor(extract(epoch from i.completed_at-i.started_at))::bigint end as elapsed_seconds from habitat_engine.inbox i join habitat_engine.runs r on r.id=i.run_id join habitat_engine.workflows w on w.id=r.workflow_id where r.owner_id=auth.uid() and i.response is not null and (i.response<>'started' or i.completed_at is not null or i.abandoned_at is not null) order by coalesce(i.completed_at,i.abandoned_at,i.responded_at) desc limit 50)x),'[]'::jsonb),
'preferences',coalesce((select to_jsonb(p)-'owner_id' from habitat_engine.notification_preferences p where owner_id=auth.uid()),jsonb_build_object('mode','off','timezone','America/Chicago','digest_time','08:00','mobile',false,'desktop',false))
) where auth.uid() is not null and public.is_member();
$$;
revoke execute on function public.free_will_finish(uuid,boolean),public.free_will_preferences(text,text,time,time,time,boolean,boolean) from public,anon;
grant execute on function public.free_will_finish(uuid,boolean),public.free_will_preferences(text,text,time,time,time,boolean,boolean) to authenticated;
