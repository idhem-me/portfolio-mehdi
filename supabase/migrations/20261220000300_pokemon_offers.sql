create table public.pokemon_offers (
  id uuid primary key default gen_random_uuid(),
  link uuid not null references public.pokemon_links(id) on delete cascade,
  proposer uuid not null references public.pokemon_players(player) on delete cascade,
  partner uuid not null references public.pokemon_players(player) on delete cascade,
  offered int not null check(offered<>0),
  requested int check(requested<>0 and requested<>offered),
  consent text check(consent in ('copy','variant','last')),
  state text not null default 'offered' check(state in ('offered','answered','completed','cancelled','declined','expired','unavailable')),
  expires timestamptz not null default now()+interval '48 hours',
  updated timestamptz not null default now(),
  check(proposer<>partner)
);
create index pokemon_proposals on public.pokemon_offers(proposer,state,updated desc);
create index pokemon_responses on public.pokemon_offers(partner,state,updated desc);
create index pokemon_link_offers on public.pokemon_offers(link,state);
alter table public.pokemon_offers enable row level security;
revoke all on public.pokemon_offers from public,anon,authenticated;
grant select,insert,update on public.pokemon_offers to service_role;

create function public.pokemon_end_friendship() returns trigger language plpgsql set search_path='' as $$
begin
  update public.pokemon_offers set state='cancelled',updated=now()
    where link=new.id and state in ('offered','answered');
  return new;
end $$;
revoke all on function public.pokemon_end_friendship() from public,anon,authenticated;
create trigger pokemon_end_friendship after update of state on public.pokemon_links
  for each row when(old.state='friends' and new.state<>'friends') execute function public.pokemon_end_friendship();

-- A signed key identifies a specific form and finish. Never trust a client quantity.
create function public.pokemon_risk(inventory jsonb,card int,incoming int)
returns text language sql immutable set search_path='' as $$
 select case
   when coalesce((inventory->>card::text)::int,0)<1 then 'missing'
   when (inventory->>card::text)::int>1 then 'copy'
   when inventory ? ((-card)::text) or incoming=-card then 'variant'
   else 'last'
 end
$$;
revoke all on function public.pokemon_risk(jsonb,int,int) from public,anon,authenticated;
grant execute on function public.pokemon_risk(jsonb,int,int) to service_role;

create function public.pokemon_propose(actor uuid,op text,ref uuid,card int,ack text,expected int)
returns boolean language plpgsql set search_path='' as $$
declare
  edge public.pokemon_links;
  proposal public.pokemon_offers;
  risk text;
  peer uuid;
begin
  -- Always lock the friendship before the offer, then the inventory.
  select * into edge from public.pokemon_links where
    id=case when op='offer' then ref else (select link from public.pokemon_offers where id=ref) end
    and state='friends' and actor in (sender,recipient) for update;
  if not found then return false; end if;
  peer=case when edge.sender=actor then edge.recipient else edge.sender end;
  if op<>'offer' then
    select * into proposal from public.pokemon_offers where id=ref and link=edge.id
      and state in ('offered','answered') for update;
    if not found or proposal.expires<=clock_timestamp() then return false; end if;
    if op='cancel' or (op='decline' and actor=proposal.partner) then
      update public.pokemon_offers set state=case when op='decline' then 'declined' else 'cancelled' end,
        updated=now() where id=ref;
      return true;
    end if;
    if op<>'answer' or actor<>proposal.partner or proposal.state<>'offered' or card=proposal.offered then return false; end if;
  end if;
  select public.pokemon_risk(album->'counts',card,proposal.offered) into risk
    from public.pokemon_albums where owner_id=actor and revision=expected and managed for update;
  if not found or risk='missing' or risk is distinct from ack then return false; end if;
  if op='offer' then
    if (select count(*) from public.pokemon_offers where proposer=actor and state in ('offered','answered') and expires>now())>=10
      or exists(select from public.pokemon_offers where link=edge.id and state in ('offered','answered') and expires>now())
      then return false; end if;
    insert into public.pokemon_offers(link,proposer,partner,offered) values(edge.id,actor,peer,card);
  else
    update public.pokemon_offers set requested=card,consent=risk,state='answered',updated=now() where id=ref;
  end if;
  return true;
end $$;
revoke all on function public.pokemon_propose(uuid,text,uuid,int,text,int) from public,anon,authenticated;
grant execute on function public.pokemon_propose(uuid,text,uuid,int,text,int) to service_role;

create function public.pokemon_inbox(actor uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object(
   'profile',(select jsonb_build_object('name',nickname,'code',code) from public.pokemon_players where player=actor),
   'links',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',p.nickname,
     'status',case when l.state='pending' then case when actor=l.sender then 'sent' else 'received' end else l.state end)
     order by l.updated desc)
     from public.pokemon_links l join public.pokemon_players p on p.player=case when actor=l.sender then l.recipient else l.sender end
     where actor in (l.sender,l.recipient) and l.state<>'removed' and (l.state<>'blocked' or l.sender=actor)),'[]'::jsonb),
   'offers',coalesce((select jsonb_agg(to_jsonb(item) order by item.updated desc) from (
     select o.id,o.link,p.nickname as name,o.proposer=actor as mine,o.offered,o.requested,
       case when o.state in ('offered','answered') and o.expires<=now() then 'expired' else o.state end as status,
       o.expires,o.updated
     from public.pokemon_offers o join public.pokemon_players p on p.player=case when actor=o.proposer then o.partner else o.proposer end
     where actor in (o.proposer,o.partner)
     order by (o.state in ('offered','answered') and o.expires>now()) desc,o.updated desc limit 100
   ) item),'[]'::jsonb),
   'revision',a.revision,'album',a.album)
 from public.pokemon_albums a where a.owner_id=actor and a.managed
$$;
revoke all on function public.pokemon_inbox(uuid) from public,anon,authenticated;
grant execute on function public.pokemon_inbox(uuid) to service_role;
