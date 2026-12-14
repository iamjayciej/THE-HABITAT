create extension if not exists pg_net with schema extensions;
-- Only the fixed internal scheduler uses this network queue.
revoke all on table net.http_request_queue,net._http_response from public,anon,authenticated;
create function habitat_engine.invoke_push_worker() returns bigint language sql security invoker set search_path='' as $$
select net.http_post(
 url:='https://eeliekmwsktfoesuquwv.supabase.co/functions/v1/habitat-free-will-push',
 headers:=jsonb_build_object('Content-Type','application/json','x-habitat-worker',(select decrypted_secret from vault.decrypted_secrets where name='habitat_free_will_worker_token')),
 body:='{"action":"worker"}'::jsonb,timeout_milliseconds:=60000
);
$$;
revoke all on function habitat_engine.invoke_push_worker() from public,anon,authenticated;
select cron.schedule('habitat-free-will-push-delivery','*/5 * * * *','select habitat_engine.invoke_push_worker();');