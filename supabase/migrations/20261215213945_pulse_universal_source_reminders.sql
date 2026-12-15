
-- Source awareness extends the existing workflow/inbox/push engine, never replaces it.
alter table habitat_engine.notification_preferences add column if not exists source_alerts boolean not null default false;
alter table habitat_engine.workflows add column if not exists source_key text;
alter table habitat_engine.workflows add column if not exists source_expires_at timestamptz;
alter table habitat_engine.workflows drop constraint workflows_kind_check;
alter table habitat_engine.workflows add constraint workflows_kind_check check(kind in ('ritual_reminder','source_reminder'));
create unique index if not exists habitat_pulse_source_once on habitat_engine.workflows(owner_id,source_key) where source_key is not null;
CREATE OR REPLACE FUNCTION public.free_will_list()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
select jsonb_build_object(
'workflows',coalesce((select jsonb_agg(to_jsonb(w)-'owner_id') from (select * from habitat_engine.workflows where owner_id=auth.uid() and kind='ritual_reminder' order by created_at desc limit 200) w),'[]'::jsonb),
'inbox',coalesce((select jsonb_agg(to_jsonb(x)) from (select i.id,w.title,w.kind,w.source_key,i.created_at,i.response,r.due_at from habitat_engine.inbox i join habitat_engine.runs r on r.id=i.run_id join habitat_engine.workflows w on w.id=r.workflow_id where r.owner_id=auth.uid() and i.response is null and w.enabled order by i.created_at desc limit 100)x),'[]'::jsonb),
'active',coalesce((select jsonb_agg(to_jsonb(x)) from (select i.id,w.title,i.started_at,i.responded_at from habitat_engine.inbox i join habitat_engine.runs r on r.id=i.run_id join habitat_engine.workflows w on w.id=r.workflow_id where r.owner_id=auth.uid() and i.response='started' and i.completed_at is null and i.abandoned_at is null order by i.responded_at asc limit 100)x),'[]'::jsonb),
'history',coalesce((select jsonb_agg(to_jsonb(x)) from (select i.id,w.title,i.response,i.responded_at,i.started_at,i.completed_at,i.abandoned_at,case when i.started_at is not null and i.completed_at is not null then floor(extract(epoch from i.completed_at-i.started_at))::bigint end as elapsed_seconds from habitat_engine.inbox i join habitat_engine.runs r on r.id=i.run_id join habitat_engine.workflows w on w.id=r.workflow_id where r.owner_id=auth.uid() and i.response is not null and (i.response<>'started' or i.completed_at is not null or i.abandoned_at is not null) order by coalesce(i.completed_at,i.abandoned_at,i.responded_at) desc limit 50)x),'[]'::jsonb),
'preferences',coalesce((select to_jsonb(p)-'owner_id' from habitat_engine.notification_preferences p where owner_id=auth.uid()),jsonb_build_object('mode','off','timezone','America/Chicago','digest_time','08:00','mobile',false,'desktop',false,'source_alerts',false))
) where auth.uid() is not null and public.is_member();
$function$

;
-- User-scoped opt-out. Existing push preferences and device permissions are untouched.
create or replace function public.free_will_sources_set(p_enabled boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); begin
 if u is null or not public.is_member() or p_enabled is null then raise exception 'Not authorized'; end if;
 insert into habitat_engine.notification_preferences(owner_id,mode,timezone,digest_time,mobile,desktop,source_alerts)
 values(u,'off','America/Chicago','08:00',false,false,p_enabled)
 on conflict(owner_id) do update set source_alerts=excluded.source_alerts;
 if not p_enabled then update habitat_engine.workflows set enabled=false,next_due_at=null where owner_id=u and kind='source_reminder'; end if;
 return p_enabled;
end $$;
revoke all on function public.free_will_sources_set(boolean) from public,anon;
grant execute on function public.free_will_sources_set(boolean) to authenticated;
-- Typed dates only. Never infer a year from MM/DD or parse arbitrary prose.
create or replace function habitat_engine.pulse_date(v text) returns date language sql immutable set search_path='' as $$
select case when v~'^\d{4}-\d{2}-\d{2}$' and pg_catalog.pg_input_is_valid(v,'date') then v::date else null end
$$;
create or replace function habitat_engine.pulse_record_candidates() returns table(owner_id uuid, source_key text, title text, expires_at timestamptz)
language sql stable set search_path='' as $$
with audience as (
 select p.owner_id,p.timezone,(now() at time zone p.timezone)::date local_day,(now() at time zone p.timezone)::time local_time,pr.role
 from habitat_engine.notification_preferences p join public.profiles pr on pr.id=p.owner_id
 where p.source_alerts and pr.role in ('admin','team')
), career as (
 select 'casting:'||id::text key,'Casting deadline: '||name title,deadline d from public.castings where pipeline_status in ('new','pursuing') and status='open'
 union all select 'opportunity:'||id::text,'Opportunity deadline: '||title,deadline from public.opportunities where status in ('new','pursuing')
 union all select 'production:'||id::text,'Production: '||title,shoot_date from public.shoots where status='planned'
 union all select 'project:'||id::text,'Project milestone: '||title,target_date from public.projects where not coalesce(archived,false) and stage not in ('completed','cancelled','archived','released')
 union all select 'session:'||id::text,'Creative session approaching',session_date from public.sessions where status in ('planned','scheduled','confirmed')
 union all select 'post:'||id::text,'Scheduled post approaching',post_date from public.posts where status in ('planned','scheduled','pending','draft')
 union all select 'partnership:'||id::text,'Partnership deadline: '||name,habitat_engine.pulse_date(post_by) from public.products where not coalesce(filmed_it,false) or coalesce(post_by,'')<>''
), records as (
 select a.owner_id,a.timezone,a.local_day,a.local_time,c.key,c.title,c.d from audience a cross join career c where a.role='admin'
 union all
 select a.owner_id,a.timezone,a.local_day,a.local_time,'health:'||r.id::text,'Health & Wellness: Appointment approaching',habitat_engine.pulse_date(left(r.content->>'date',10))
 from audience a join public.private_spaces s on s.owner_id=a.owner_id and s.residence_area='health-wellness'
 join public.private_space_records r on r.space_id=s.id where r.content->>'category'='Appointments' and r.content->>'status' in ('Scheduled','Confirmed')
 union all
 select a.owner_id,a.timezone,a.local_day,a.local_time,
 case when s.residence_area='home-management' then 'household:' else 'kitchen:' end||r.id::text,
 case when s.residence_area='home-management' then 'Home Management: Scheduled task approaching' else 'Kitchen & Recipes: Scheduled restock approaching' end,
 habitat_engine.pulse_date(r.content->>'reminder_date')
 from audience a join public.private_spaces s on s.residence_area in ('home-management','bayou-blend') and (s.owner_id=a.owner_id or exists(select 1 from public.residence_space_members m where m.space_id=s.id and m.member_id=a.owner_id))
 join public.private_space_records r on r.space_id=s.id
)
select owner_id,key||':'||d::text,left(coalesce(title,'Scheduled item approaching'),120),((d+1)::timestamp at time zone timezone)
from records where d between local_day and local_day+1 and (d=local_day or local_time>=time '09:00')
$$;
create or replace function habitat_engine.pulse_queue_records() returns integer language plpgsql set search_path='' as $$
declare n integer; begin
 update habitat_engine.workflows set enabled=false,next_due_at=null where kind='source_reminder' and source_expires_at<=now() and enabled;
 insert into habitat_engine.workflows(owner_id,kind,enabled,next_due_at,title,timezone,source_key,source_expires_at)
 select c.owner_id,'source_reminder',true,now(),c.title,'UTC',c.source_key,c.expires_at
 from habitat_engine.pulse_record_candidates() c
 on conflict (owner_id,source_key) where source_key is not null do nothing;
 get diagnostics n=row_count; return n;
end $$;
-- Independent, one-time authorization for scheduled calendar reads; no reusable secret in cron.
create table if not exists habitat_engine.calendar_worker_invocations(token_hash bytea primary key,expires_at timestamptz not null);
alter table habitat_engine.calendar_worker_invocations enable row level security;
revoke all on habitat_engine.calendar_worker_invocations from public,anon,authenticated;
create or replace function habitat_engine.invoke_calendar_worker() returns bigint language plpgsql set search_path='' as $$
declare t text:=encode(extensions.gen_random_bytes(32),'hex'); req bigint;
begin
 if not exists(select 1 from public.habitat_calendar_connections c join habitat_engine.notification_preferences p using(owner_id) where p.source_alerts) then return null; end if;
 delete from habitat_engine.calendar_worker_invocations where expires_at<=now();
 insert into habitat_engine.calendar_worker_invocations values(extensions.digest(t,'sha256'),now()+interval '90 seconds');
 req:=net.http_post(url:='https://eeliekmwsktfoesuquwv.supabase.co/functions/v1/habitat-calendar',headers:=jsonb_build_object('Content-Type','application/json','x-habitat-calendar-worker',t),body:='{"action":"worker"}'::jsonb,timeout_milliseconds:=60000);
 return req;
end $$;
create or replace function public.habitat_pulse_calendar_claim(p_token text) returns boolean language plpgsql security definer set search_path='' as $$
declare n integer; begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return false; end if;
 delete from habitat_engine.calendar_worker_invocations where token_hash=extensions.digest(p_token,'sha256') and expires_at>now();
 get diagnostics n=row_count; return n=1;
end $$;
create or replace function public.habitat_pulse_calendar_owners() returns table(owner_id uuid) language sql stable security definer set search_path='' as $$
 select p.owner_id from habitat_engine.notification_preferences p join public.profiles pr on pr.id=p.owner_id where p.source_alerts and pr.role in ('admin','team') and exists(select 1 from public.habitat_calendar_connections c where c.owner_id=p.owner_id)
$$;
create or replace function public.habitat_pulse_calendar_enqueue(p_owner uuid,p_slot text,p_version timestamptz,p_events jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare n integer; begin
 if not exists(select 1 from public.habitat_calendar_connections c join habitat_engine.notification_preferences p using(owner_id) join public.profiles pr on pr.id=c.owner_id where c.owner_id=p_owner and c.slot=p_slot and c.updated_at=p_version and p.source_alerts and pr.role in ('admin','team')) then return 0; end if;
 if jsonb_typeof(p_events)<>'array' or jsonb_array_length(p_events)>100 then return 0; end if;
 insert into habitat_engine.workflows(owner_id,kind,enabled,next_due_at,title,timezone,source_key,source_expires_at)
 select p_owner,'source_reminder',true,now(),case p_slot when 'team' then 'Team calendar: Event approaching' else 'Personal calendar: Event approaching' end,'UTC','calendar:'||e.key,e.start_at+interval '1 hour'
 from jsonb_to_recordset(p_events) as e(key text,start_at timestamptz)
 where e.key~'^[0-9a-f]{64}$' and e.start_at between now() and now()+interval '31 minutes'
 on conflict (owner_id,source_key) where source_key is not null do nothing;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function public.habitat_pulse_calendar_claim(text), public.habitat_pulse_calendar_owners(), public.habitat_pulse_calendar_enqueue(uuid,text,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.habitat_pulse_calendar_claim(text), public.habitat_pulse_calendar_owners(), public.habitat_pulse_calendar_enqueue(uuid,text,timestamptz,jsonb) to service_role;
revoke all on function habitat_engine.pulse_date(text),habitat_engine.pulse_record_candidates(),habitat_engine.pulse_queue_records(),habitat_engine.invoke_calendar_worker() from public,anon,authenticated;
-- Calendar source is activated separately after worker deployment.
select cron.schedule('habitat-pulse-records','2-59/5 * * * *','select habitat_engine.pulse_queue_records()');
