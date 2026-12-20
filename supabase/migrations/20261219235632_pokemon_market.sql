-- A listed card and the leading bid leave their respective albums until settlement.
create table public.pokemon_auctions (
  id uuid primary key default gen_random_uuid(),
  seller uuid not null references public.pokemon_albums(owner_id),
  card integer not null check(abs(card) between 1 and 251),
  price integer not null check(price > 0),
  leader uuid references public.pokemon_albums(owner_id) check(leader <> seller),
  expires timestamptz not null default clock_timestamp() + interval '24 hours',
  settled boolean not null default false
);
create index pokemon_auction_end on public.pokemon_auctions(expires) where not settled;
create index pokemon_auction_seller on public.pokemon_auctions(seller,settled);
create index pokemon_auction_leader on public.pokemon_auctions(leader);
create table public.pokemon_bids (
  auction uuid not null references public.pokemon_auctions(id) on delete cascade,
  bidder uuid not null references public.pokemon_albums(owner_id),
  amount int not null check(amount>0),
  placed timestamptz not null default clock_timestamp(),
  primary key (auction,amount)
);
create index pokemon_bid_history on public.pokemon_bids(bidder,auction);
alter table public.pokemon_auctions enable row level security;
alter table public.pokemon_bids enable row level security;
revoke all on public.pokemon_auctions,public.pokemon_bids from public,anon,authenticated;
grant select,insert,update on public.pokemon_auctions to service_role;
grant select,insert on public.pokemon_bids to service_role;

create function public.pokemon_list_card(actor uuid, expected int, item int, amount int, ack text)
returns boolean language plpgsql set search_path='' as $$
declare inv jsonb; copies int;
begin
  if amount not between 1 and 1000000 or abs(item) not between 1 and 251 then return false; end if;
  select album->'counts' into inv from public.pokemon_albums
    where owner_id=actor and managed and revision=expected for update;
  if not found or public.pokemon_risk(inv,item,null) is distinct from ack
    or ack not in ('copy','variant','last') then return false; end if;
  if (select count(*) from public.pokemon_auctions where seller=actor and not settled)>=10 then return false; end if;
  copies := (inv->>item::text)::int;
  if copies=1 then inv:=inv-item::text;
  else inv:=jsonb_set(inv,array[item::text],to_jsonb(copies-1)); end if;
  update public.pokemon_albums set album=jsonb_set(album,'{counts}',inv),revision=revision+1 where owner_id=actor;
  insert into public.pokemon_auctions(seller,card,price) values(actor,item,amount);
  return true;
end $$;

create function public.pokemon_bid(actor uuid,expected int,ref uuid,amount int)
returns boolean language plpgsql set search_path='' as $$
declare lot public.pokemon_auctions%rowtype;
begin
  select * into lot from public.pokemon_auctions where id=ref and not settled for update;
  if not found or actor=lot.seller or actor=lot.leader or lot.expires<=clock_timestamp()
    or amount is distinct from lot.price+(case when lot.leader is null then 0 else 1 end)
    then return false; end if;
  -- Same ordering as bilateral trades. Never raise a stale bid automatically.
  perform 1 from public.pokemon_albums where owner_id in (actor,lot.leader) order by owner_id for update;
  if lot.expires<=clock_timestamp() then return false; end if;
  update public.pokemon_albums set revision=revision+1,
    album=jsonb_set(album,'{coins}',to_jsonb(coalesce((album->>'coins')::bigint,500)-amount))
    where owner_id=actor and managed and revision=expected and coalesce((album->>'coins')::bigint,500)>=amount;
  if not found then return false; end if;
  update public.pokemon_albums set revision=revision+1,
    album=jsonb_set(album,'{coins}',to_jsonb(coalesce((album->>'coins')::bigint,500)+lot.price))
    where owner_id=lot.leader;
  insert into public.pokemon_bids(auction,bidder,amount) values(ref,actor,amount);
  update public.pokemon_auctions set leader=actor,price=amount,
    expires=case when expires-clock_timestamp()<=interval '30 seconds' then expires+interval '30 seconds' else expires end
    where id=ref;
  return true;
end $$;

create function public.pokemon_settle() returns void language plpgsql set search_path='' as $$
declare lot public.pokemon_auctions%rowtype;
begin
  for lot in select * from public.pokemon_auctions where not settled and expires<=now()
    order by expires limit 100 for update skip locked loop
    perform 1 from public.pokemon_albums where owner_id in (lot.seller,lot.leader) order by owner_id for update;
    update public.pokemon_albums set revision=revision+1,
      album=jsonb_set(album,array['counts',lot.card::text],to_jsonb(coalesce((album->'counts'->>lot.card::text)::int,0)+1))
      where owner_id=coalesce(lot.leader,lot.seller);
    if lot.leader is not null then
      update public.pokemon_albums set revision=revision+1,
        album=jsonb_set(album,'{coins}',to_jsonb(coalesce((album->>'coins')::bigint,500)+lot.price))
        where owner_id=lot.seller;
    end if;
    update public.pokemon_auctions set settled=true where id=lot.id;
  end loop;
end $$;

create function public.pokemon_market(actor uuid) returns jsonb language sql stable set search_path='' as $$
  select public.pokemon_inbox(actor) || jsonb_build_object('lots',coalesce(jsonb_agg(to_jsonb(row_data)
    order by settled,case when settled then -extract(epoch from expires) else extract(epoch from expires) end),'[]'::jsonb))
  from (
    select a.id,a.card,a.price,a.expires,a.settled,a.seller=actor as mine,
      coalesce(a.leader=actor,false) as leading,a.leader is not null as contested,
      exists(select 1 from public.pokemon_bids b where b.auction=a.id and b.bidder=actor) as participated
    from public.pokemon_auctions a where not settled or
      (expires>now()-interval '7 days' and (seller=actor or exists(
        select 1 from public.pokemon_bids b where b.auction=a.id and b.bidder=actor)))
  ) row_data
$$;
revoke all on function public.pokemon_list_card(uuid,int,int,int,text),public.pokemon_bid(uuid,int,uuid,int),
  public.pokemon_market(uuid),public.pokemon_settle() from public,anon,authenticated;
grant execute on function public.pokemon_list_card(uuid,int,int,int,text),public.pokemon_bid(uuid,int,uuid,int),
  public.pokemon_market(uuid) to service_role;

-- Scheduled by the migration owner. No client can run the worker.
create extension if not exists pg_cron;
select cron.schedule('pokemon-auction-settlement','* * * * *','select public.pokemon_settle()');
