create function radio_private.account_activity()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  current_session text := auth.jwt()->>'session_id';
begin
  if not radio_private.account_verified() or not exists (
    select 1 from auth.sessions s
    where s.user_id = owner_id and s.id::text = current_session
      and (s.not_after is null or s.not_after > now())
  ) then
    raise insufficient_privilege;
  end if;

  return jsonb_build_object(
    'devices', (
      select coalesce(jsonb_agg(to_jsonb(device) order by device.current_device desc, device.last_active_at desc), '[]')
      from (
        select s.id::text = current_session as current_device,
          s.created_at as signed_in_at,
          greatest(s.created_at, s.refreshed_at at time zone 'UTC') as last_active_at,
          left(s.user_agent, 512) as user_agent,
          host(s.ip) as ip_address
        from auth.sessions s
        where s.user_id = owner_id and (s.not_after is null or s.not_after > now())
        order by current_device desc, last_active_at desc
        limit 30
      ) device
    ),
    'activity', (
      select coalesce(jsonb_agg(to_jsonb(event) order by event.created_at desc), '[]')
      from (
        select combined.* from (
          select 'security-' || n.id as key, n.event, n.created_at, null::text as ip_address
          from public.radio_security_notifications n
          where n.user_id = owner_id and n.created_at >= now() - interval '30 days'
          union all
          select 'auth-' || a.id, case a.payload->>'action'
            when 'login' then 'Sign-in recorded'
            when 'logout' then 'Sign-out recorded'
          end, a.created_at, left(nullif(a.ip_address, ''), 64)
          from auth.audit_log_entries a
          where a.payload->>'actor_id' = owner_id::text
            and a.payload->>'action' in ('login', 'logout')
            and a.created_at >= now() - interval '30 days'
        ) combined
        order by combined.created_at desc
        limit 50
      ) event
    )
  );
end;
$$;
revoke all on function radio_private.account_activity() from public, anon;
grant execute on function radio_private.account_activity() to authenticated;

create function public.radio_account_activity()
returns jsonb language sql stable security invoker set search_path = ''
as $$ select radio_private.account_activity() $$;
revoke all on function public.radio_account_activity() from public, anon;
grant execute on function public.radio_account_activity() to authenticated;
