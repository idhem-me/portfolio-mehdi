-- Only the account API can resolve a code or map a friendship to auth IDs.
create table public.pokemon_players (
  player uuid primary key references public.pokemon_albums(owner_id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 24),
  code text unique not null default upper(left(replace(gen_random_uuid()::text,'-',''),12)),
  attempts int not null default 0,
  window_start timestamptz not null default now()
);
create table public.pokemon_links (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references public.pokemon_players(player) on delete cascade,
  recipient uuid not null references public.pokemon_players(player) on delete cascade,
  state text not null default 'pending' check(state in ('pending','friends','blocked','removed')),
  updated timestamptz not null default now(),
  check(sender<>recipient)
);
create unique index pokemon_pair on public.pokemon_links(least(sender,recipient),greatest(sender,recipient));
create index pokemon_sent on public.pokemon_links(sender,state);
create index pokemon_received on public.pokemon_links(recipient,state);
alter table public.pokemon_players enable row level security;
alter table public.pokemon_links enable row level security;
revoke all on public.pokemon_players,public.pokemon_links from public,anon,authenticated;
grant select,insert,update on public.pokemon_players,public.pokemon_links to service_role;

create function public.pokemon_friend(actor uuid, op text, link_id uuid, val text)
returns boolean language plpgsql set search_path='' as $$
declare
  peer uuid;
  edge public.pokemon_links;
  tries int;
begin
  if op='join' then
    insert into public.pokemon_players(player,nickname)
      select actor,val from public.pokemon_albums where owner_id=actor and managed
      on conflict do nothing;
    return found;
  end if;
  if op='rotate' then
    update public.pokemon_players set code=upper(left(replace(gen_random_uuid()::text,'-',''),12)) where player=actor;
    return found;
  end if;
  if op='invite' then
    -- Do not raise for rejected lookups: the attempt counter must commit.
    update public.pokemon_players set
      attempts=case when window_start<=now()-interval '10 minutes' then 1 else attempts+1 end,
      window_start=case when window_start<=now()-interval '10 minutes' then now() else window_start end
      where player=actor returning attempts into tries;
    if not found or tries>10 then return false; end if;
    select player into peer from public.pokemon_players where code=val;
    if not found or peer=actor or (select count(*) from public.pokemon_links where sender=actor and state='pending')>=20 then return false; end if;
    insert into public.pokemon_links(sender,recipient) values(actor,peer)
      on conflict (least(sender,recipient),greatest(sender,recipient)) do update
      set sender=actor,recipient=peer,state='pending',updated=now()
      where pokemon_links.state='removed';
    return found;
  end if;
  select * into edge from public.pokemon_links where id=link_id and actor in (sender,recipient) for update;
  if not found then return false; end if;
  if op='accept' and edge.state='pending' and edge.recipient=actor then
    update public.pokemon_links set state='friends',updated=now() where id=link_id;
  elsif op='block' and edge.state in ('pending','friends') then
    update public.pokemon_links set state='blocked',sender=actor,
      recipient=case when edge.sender=actor then edge.recipient else edge.sender end,updated=now() where id=link_id;
  elsif (op='remove' and edge.state in ('pending','friends')) or
        (op='unblock' and edge.state='blocked' and edge.sender=actor) then
    update public.pokemon_links set state='removed',updated=now() where id=link_id;
  else return false;
  end if;
  return true;
end $$;
revoke all on function public.pokemon_friend(uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.pokemon_friend(uuid,text,uuid,text) to service_role;
