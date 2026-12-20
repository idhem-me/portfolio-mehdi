-- Preserve all legacy keys. Only currently released specials can enter the market.
alter function public.pokemon_trade_rank(int) rename to pokemon_base_rank;
create function public.pokemon_trade_rank(card int) returns int language sql immutable strict set search_path='' as $$
 select case when abs(card::bigint) in (30080,30081,30082,30083,30084,30085,30094,30095,30096,30097,30098,30148,30158,30160,30159) then 4
 when abs(card::bigint) in (30033,30195,30034,30035,30196,30036,30197,30198,30090,30073,30199,30304,30305,30278,30200,30037,30201,30279,30071,30038,30202,30203,30039,30280,30040,30041,30204,30205,30042,30206,30281,30043,30044,30282,30283,30045,30072,30046,30047,30284,30048,30049) then 5
 else public.pokemon_base_rank(card) end
$$;
create function public.pokemon_available_card(item int) returns boolean language sql immutable strict set search_path='' as $$
 select abs(item::bigint) between 1 and 251 or
 (abs(item::bigint)>=30000 and public.pokemon_trade_rank(item) is not null)
$$;
revoke all on function public.pokemon_trade_rank(int),public.pokemon_available_card(int) from public,anon,authenticated;
grant execute on function public.pokemon_trade_rank(int),public.pokemon_available_card(int) to service_role;
alter table public.pokemon_auctions drop constraint pokemon_auctions_card_check,
 add constraint pokemon_auctions_card_check check(public.pokemon_available_card(card));

create or replace function public.pokemon_list_card(actor uuid, expected int, item int, amount int, ack text)
returns boolean language plpgsql set search_path='' as $$
declare inv jsonb; copies int;
begin
  if amount not between 1 and 1000000 or not public.pokemon_available_card(item) then return false; end if;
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
