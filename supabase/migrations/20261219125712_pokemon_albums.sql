create table public.pokemon_albums (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  album jsonb not null check (jsonb_typeof(album) = 'object' and jsonb_typeof(album->'counts') = 'object' and album ?& array['counts','spent','since'] and octet_length(album::text) <= 65536),
  revision integer not null default 1 check (revision > 0)
);
alter table public.pokemon_albums enable row level security;
revoke all on public.pokemon_albums from public, anon, authenticated;
grant select, insert (album), update (album, revision) on public.pokemon_albums to authenticated;
create policy pokemon_album_owner on public.pokemon_albums
  for all to authenticated
  using ((select auth.uid()) = owner_id and (select auth.jwt()->>'is_anonymous') = 'false')
  with check ((select auth.uid()) = owner_id and (select auth.jwt()->>'is_anonymous') = 'false');
