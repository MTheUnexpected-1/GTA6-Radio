create or replace function public.radio_merge_library(incoming_favourites jsonb, incoming_playlists jsonb)
returns void language plpgsql security invoker set search_path = ''
as $$
begin
  if jsonb_typeof(incoming_favourites) is distinct from 'array'
     or jsonb_typeof(incoming_playlists) is distinct from 'array'
     or pg_column_size(incoming_favourites) + pg_column_size(incoming_playlists) > 250000
     or exists (select 1 from jsonb_array_elements(incoming_favourites) f where jsonb_typeof(f) <> 'string')
     or exists (
       select 1 from jsonb_array_elements(incoming_playlists) p
       where jsonb_typeof(p->'id') is distinct from 'string'
          or jsonb_typeof(p->'name') is distinct from 'string'
          or jsonb_typeof(p->'tracks') is distinct from 'array'
          or p->'tracks' @? '$[*] ? (@.type() != "string")'
     )
  then
    raise exception 'Unsupported cloud library data.';
  end if;

  insert into public.radio_account_data as saved (user_id, favourites, playlists)
  values (auth.uid(), incoming_favourites, incoming_playlists)
  on conflict (user_id) do update set
    favourites = (
      select coalesce(jsonb_agg(distinct value), '[]')
      from jsonb_array_elements(saved.favourites || excluded.favourites)
    ),
    playlists = (
      with entries as (
        select value->>'id' as id, value->>'name' as name, value->'tracks' as tracks, playlist_position
        from jsonb_array_elements(saved.playlists || excluded.playlists)
          with ordinality entry(value, playlist_position)
      ),
      names as (
        select distinct on (id) id, name from entries order by id, playlist_position desc
      ),
      first_occurrences as (
        select distinct on (entry.id, item.track)
          entry.id, item.track, entry.playlist_position, item.track_position
        from entries entry
        cross join lateral jsonb_array_elements(entry.tracks) with ordinality item(track, track_position)
        order by entry.id, item.track, entry.playlist_position, item.track_position
      ),
      playlists as (
        select id, jsonb_agg(track order by playlist_position, track_position) as tracks
        from first_occurrences group by id
      )
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', names.id, 'name', names.name, 'tracks', coalesce(playlists.tracks, '[]')
      ) order by names.id), '[]')
      from names left join playlists using (id)
    ),
    updated_at = now();
end;
$$;

-- Return just the current account's password status, without exposing auth.users.
create function radio_private.has_password()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users
    where id = auth.uid() and nullif(encrypted_password, '') is not null
      and radio_private.account_verified()
  );
$$;
revoke all on function radio_private.has_password() from public, anon;
grant execute on function radio_private.has_password() to authenticated;

create function public.radio_has_password()
returns boolean language sql stable security invoker set search_path = ''
as $$ select radio_private.has_password() $$;
revoke all on function public.radio_has_password() from public, anon;
grant execute on function public.radio_has_password() to authenticated;
