create function public.pokemon_swap(inventory jsonb,give int,receive int)
returns jsonb language sql immutable strict set search_path='' as $$
 select jsonb_set(
   case when (inventory->>give::text)::int=1 then inventory-give::text
     else jsonb_set(inventory,array[give::text],to_jsonb((inventory->>give::text)::int-1)) end,
   array[receive::text],to_jsonb(coalesce((inventory->>receive::text)::int,0)+1))
$$;
revoke all on function public.pokemon_swap(jsonb,int,int) from public,anon,authenticated;
grant execute on function public.pokemon_swap(jsonb,int,int) to service_role;

create function public.pokemon_confirm(actor uuid,ref uuid,ack text,expected int)
returns boolean language plpgsql set search_path='' as $$
declare
  deal public.pokemon_offers;
  mine public.pokemon_albums;
  theirs public.pokemon_albums;
  own_risk text;
begin
  perform 1 from public.pokemon_links where id=(select link from public.pokemon_offers where id=ref and proposer=actor)
    and state='friends' and actor in (sender,recipient) for update;
  if not found then return false; end if;
  select * into deal from public.pokemon_offers where id=ref and proposer=actor for update;
  if not found then return false; end if;
  if deal.state='completed' then return true; end if;
  if deal.state<>'answered' or not public.pokemon_compatible(deal.offered,deal.requested) then return false; end if;
  perform 1 from public.pokemon_albums where owner_id in (deal.proposer,deal.partner) order by owner_id for update;
  select * into strict mine from public.pokemon_albums where owner_id=actor and managed;
  select * into strict theirs from public.pokemon_albums where owner_id=deal.partner and managed;
  if deal.expires<=clock_timestamp() or mine.revision is distinct from expected then return false; end if;
  own_risk=public.pokemon_risk(mine.album->'counts',deal.offered,deal.requested);
  if own_risk='missing' or public.pokemon_risk(theirs.album->'counts',deal.requested,deal.offered) is distinct from deal.consent then
    update public.pokemon_offers set state='unavailable',updated=now() where id=ref;
    return false;
  end if;
  if own_risk is distinct from ack then return false; end if;
  -- Any write failure aborts both inventories and the history entry.
  update public.pokemon_albums set revision=revision+1,album=jsonb_set(album,'{counts}',
    public.pokemon_swap(album->'counts',deal.offered,deal.requested)) where owner_id=actor;
  update public.pokemon_albums set revision=revision+1,album=jsonb_set(album,'{counts}',
    public.pokemon_swap(album->'counts',deal.requested,deal.offered)) where owner_id=deal.partner;
  update public.pokemon_offers set state='completed',updated=now() where id=ref;
  return true;
end $$;
revoke all on function public.pokemon_confirm(uuid,uuid,text,int) from public,anon,authenticated;
grant execute on function public.pokemon_confirm(uuid,uuid,text,int) to service_role;
