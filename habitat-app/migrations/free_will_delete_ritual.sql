create or replace function public.free_will_delete(p_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
if auth.uid() is null or not public.is_member() or p_id is null then raise exception 'Not authorized'; end if;
delete from habitat_engine.workflows where id=p_id and owner_id=auth.uid();
return found;
end $$;
revoke execute on function public.free_will_delete(uuid) from public,anon;
grant execute on function public.free_will_delete(uuid) to authenticated;
