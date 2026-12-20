-- Only the account API can write profiles. Negative keys denote shiny copies.
alter table public.pokemon_players add column avatar integer
  check (avatar is null or public.pokemon_available_card(avatar));

create function public.pokemon_save_profile(actor uuid, expected int, nickname_input text, portrait int)
returns boolean language plpgsql set search_path='' as $$
declare inventory jsonb;
begin
  if nickname_input is null or char_length(btrim(nickname_input)) not between 2 and 24
    or nickname_input ~ '[[:cntrl:]@]' then return false; end if;
  -- Serialize selection with sales and transfers, always locking the album first.
  select album->'counts' into inventory from public.pokemon_albums
    where owner_id=actor and managed and revision=expected for update;
  if not found or (portrait is not null and
    (not public.pokemon_available_card(portrait) or
     coalesce((inventory->>portrait::text)::int,0)<1)) then return false; end if;
  insert into public.pokemon_players(player,nickname,avatar)
    values(actor,btrim(nickname_input),portrait)
    on conflict(player) do update set nickname=excluded.nickname, avatar=excluded.avatar;
  return true;
end
$$;
revoke all on function public.pokemon_save_profile(uuid,int,text,int) from public,anon,authenticated;
grant execute on function public.pokemon_save_profile(uuid,int,text,int) to service_role;

create function public.pokemon_clear_avatar() returns trigger
language plpgsql set search_path='' as $$
begin
  update public.pokemon_players set avatar=null where player=new.owner_id
    and avatar is not null and coalesce((new.album->'counts'->>avatar::text)::int,0)<1;
  return new;
end
$$;
revoke all on function public.pokemon_clear_avatar() from public,anon,authenticated;
create trigger pokemon_check_avatar after update of album on public.pokemon_albums
  for each row when (new.managed and old.album->'counts' is distinct from new.album->'counts')
  execute function public.pokemon_clear_avatar();

create or replace function public.pokemon_inbox(actor uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object(
   'profile',(select jsonb_build_object('name',nickname,'avatar',avatar,'code',code) from public.pokemon_players where player=actor),
   'links',coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'name',p.nickname,'avatar',p.avatar,
     'status',case when l.state='pending' then case when actor=l.sender then 'sent' else 'received' end else l.state end)
     order by l.updated desc)
     from public.pokemon_links l join public.pokemon_players p on p.player=case when actor=l.sender then l.recipient else l.sender end
     where actor in (l.sender,l.recipient) and l.state<>'removed' and (l.state<>'blocked' or l.sender=actor)),'[]'::jsonb),
   'offers',coalesce((select jsonb_agg(to_jsonb(item) order by item.updated desc) from (
     select o.id,o.link,p.nickname as name,p.avatar,o.proposer=actor as mine,o.offered,o.requested,
       case when o.state in ('offered','answered') and o.expires<=now() then 'expired' else o.state end as status,
       o.expires,o.updated
     from public.pokemon_offers o join public.pokemon_players p on p.player=case when actor=o.proposer then o.partner else o.proposer end
     where actor in (o.proposer,o.partner)
     order by (o.state in ('offered','answered') and o.expires>now()) desc,o.updated desc limit 100
   ) item),'[]'::jsonb),
   'revision',a.revision,'album',a.album)
 from public.pokemon_albums a where a.owner_id=actor and a.managed
$$;
create or replace function public.pokemon_market(actor uuid) returns jsonb language sql stable set search_path='' as $$
  select public.pokemon_inbox(actor) || jsonb_build_object('lots',coalesce(jsonb_agg(to_jsonb(row_data)
    order by settled,case when settled then -extract(epoch from expires) else extract(epoch from expires) end),'[]'::jsonb))
  from (
    select p.nickname as name,p.avatar,a.id,a.card,a.price,a.expires,a.settled,a.seller=actor as mine,
      coalesce(a.leader=actor,false) as leading,a.leader is not null as contested,
      exists(select 1 from public.pokemon_bids b where b.auction=a.id and b.bidder=actor) as participated
    from public.pokemon_auctions a left join public.pokemon_players p on p.player=a.seller where not settled or
      (expires>now()-interval '7 days' and (seller=actor or exists(
        select 1 from public.pokemon_bids b where b.auction=a.id and b.bidder=actor)))
  ) row_data
$$;
