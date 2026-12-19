-- Existing clients can only edit albums that have not joined server-managed play.
alter table public.pokemon_albums add column managed boolean not null default false;
create policy pokemon_managed_guard on public.pokemon_albums as restrictive
  for update to authenticated using (not managed) with check (not managed);
grant select,insert,update on public.pokemon_albums to service_role;
