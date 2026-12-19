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

-- Snapshot of describe() for all national and alternate form keys.
-- pokemon-trade-api.test.ts compares every entry to the game catalogue.
create function public.pokemon_trade_rank(card int)
returns int language sql immutable strict set search_path='' as $$
  select case
    when abs(card::bigint) in (
      1,4,7,10,13,16,19,21,23,27,29,32,37,41,43,46,48,50,
      52,54,56,58,60,63,66,69,72,74,77,79,81,83,84,86,88,90,
      92,95,96,98,100,102,104,108,109,111,114,116,118,120,123,129,133,137,
      138,140,147,152,155,158,161,163,165,167,170,172,173,174,175,177,179,187,
      190,191,193,194,198,200,203,204,206,207,209,211,215,216,218,220,222,223,
      228,231,234,236,238,239,240,246,252,255,258,261,263,265,270,273,276,278,
      280,283,285,287,290,293,296,298,299,300,304,307,309,316,318,320,322,325,
      328,331,333,339,341,343,345,347,349,353,355,360,361,363,366,371,374,387,
      390,393,396,399,401,403,406,408,410,412,415,418,420,422,425,427,431,433,
      434,436,438,439,440,443,446,447,449,451,453,456,458,459,495,498,501,504,
      506,509,511,513,515,517,519,522,524,527,529,532,535,540,543,546,548,550,
      551,554,557,559,562,564,566,568,570,572,574,577,580,582,585,588,590,592,
      595,597,599,602,605,607,610,613,616,619,622,624,627,629,633,636,650,653,
      656,659,661,664,667,669,672,674,677,679,682,684,686,688,690,692,694,696,
      698,704,708,710,712,714,722,725,728,731,734,736,739,742,744,747,749,751,
      753,755,757,759,761,767,769,782,810,813,816,819,821,824,827,829,831,833,
      835,837,840,843,846,848,850,852,854,856,859,868,872,878,884,885,906,909,
      912,915,917,919,921,924,926,928,932,935,938,940,942,944,946,948,951,953,
      955,957,960,963,965,969,971,974,996,999,1012,10193,10203,10205,10207,10209,10211,10214,
      10320,10321,10323,10325,10332,10333,10335,10338,10398,10400,10403,10404,10407,10422
    ) then 0
    when abs(card::bigint) in (
      2,5,8,11,14,17,25,30,33,35,39,42,44,57,61,64,67,70,
      75,82,93,112,113,117,122,125,126,148,153,156,159,176,180,183,188,217,
      221,233,247,253,256,259,264,266,268,271,274,281,288,294,305,315,329,356,
      364,372,375,388,391,394,397,404,444,496,499,502,507,520,525,533,536,541,
      544,552,575,578,583,600,603,608,611,625,634,651,654,657,662,665,670,680,
      705,723,726,729,732,737,762,783,811,814,817,822,825,838,857,860,886,907,
      910,913,922,929,933,958,997,1011,10212,10327,10334,10410
    ) then 1
    when abs(card::bigint) in (
      20,22,24,28,38,47,49,51,53,55,59,73,78,80,85,87,89,91,
      97,99,101,103,105,106,107,110,115,119,121,124,127,128,130,131,132,134,
      135,136,139,141,142,143,162,164,166,168,171,178,185,192,195,196,197,199,
      201,202,205,208,210,212,213,214,219,224,225,226,227,229,232,235,237,241,
      262,277,279,284,286,291,292,297,301,302,303,308,310,311,312,313,314,317,
      319,321,323,324,326,327,332,334,335,336,337,338,340,342,344,346,348,350,
      351,352,354,357,358,359,362,367,368,369,370,400,402,409,411,413,414,416,
      417,419,421,423,424,426,428,429,430,432,435,437,441,442,448,450,452,454,
      455,457,460,461,463,465,469,470,471,472,476,478,479,505,510,512,514,516,
      518,523,528,530,531,538,539,547,549,555,556,558,560,561,563,565,567,569,
      571,573,581,586,587,589,591,593,594,596,598,606,614,615,617,618,620,621,
      623,626,628,630,631,632,637,660,668,673,675,676,678,683,685,687,689,691,
      693,695,697,699,700,701,702,703,707,709,711,713,715,735,740,741,743,745,
      746,748,750,752,754,756,758,760,764,765,766,768,770,771,774,775,776,777,
      778,779,780,781,820,828,830,832,834,836,841,842,844,845,847,849,851,853,
      855,863,864,865,867,869,870,871,873,874,875,876,877,879,880,881,882,883,
      899,900,902,903,904,916,918,920,925,927,931,936,937,939,941,943,945,947,
      949,950,952,954,956,961,962,964,966,967,968,970,972,973,975,976,977,978,
      980,981,982,984,985,986,987,988,989,990,991,992,993,994,995,1000,1005,1006,
      1009,1010,1013,1018,1020,1021,1022,1023,10001,10002,10003,10004,10005,10006,10007,10008,10009,10010,
      10011,10012,10013,10014,10015,10016,10017,10018,10019,10020,10021,10022,10023,10024,10025,10026,10027,10028,
      10029,10030,10058,10059,10060,10061,10062,10194,10204,10206,10208,10210,10215,10216,10217,10322,10324,10326,
      10331,10336,10337,10339,10399,10401,10406,10408,10409,10412,10419,10420,10421
    ) then 2
    when abs(card::bigint) in (
      3,6,9,12,15,18,26,31,34,36,40,45,62,65,68,71,76,94,
      149,154,157,160,169,181,182,184,186,189,230,242,248,254,257,260,267,269,
      272,275,282,289,295,306,330,365,373,376,389,392,395,398,405,407,445,462,
      464,466,467,468,473,474,475,477,497,500,503,508,521,526,534,537,542,545,
      553,576,579,584,601,604,609,612,635,652,655,658,663,666,671,681,706,724,
      727,730,733,738,763,784,812,815,818,823,826,839,858,861,862,866,887,901,
      908,911,914,923,930,934,959,979,983,998,1019,10086,10087,10088,10089,10090,10091,10092,
      10093,10094,10095,10096,10097,10098,10099,10100,10101,10102,10161,10162,10202,10213,10402,10405,10411,10413
    ) then 3
    when abs(card::bigint) in (
      144,145,146,150,243,244,245,249,250,377,378,379,380,381,382,383,384,480,
      481,482,483,484,485,486,487,488,638,639,640,641,642,643,644,645,646,716,
      717,718,772,773,785,786,787,788,789,790,791,792,793,794,795,796,797,798,
      799,800,803,804,805,806,888,889,890,891,892,894,895,896,897,898,905,1001,
      1002,1003,1004,1007,1008,1014,1015,1016,1017,1024,10328,10329,10330
    ) then 4
    when abs(card::bigint) in (
      151,251,385,386,489,490,491,492,493,494,647,648,649,719,720,721,801,802,
      807,808,809,893,1025,10031,10032,10033
    ) then 5
  end
$$;
create function public.pokemon_compatible(first_card int,second_card int)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(first_card<>second_card and (
    (first_card<0 and second_card<0 and public.pokemon_trade_rank(first_card) is not null
      and public.pokemon_trade_rank(second_card) is not null)
    or (first_card>0 and second_card>0 and
      public.pokemon_trade_rank(first_card)=public.pokemon_trade_rank(second_card))
  ),false)
$$;
revoke all on function public.pokemon_trade_rank(int),public.pokemon_compatible(int,int) from public,anon,authenticated;
grant execute on function public.pokemon_trade_rank(int),public.pokemon_compatible(int,int) to service_role;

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
    if op<>'answer' or actor<>proposal.partner or proposal.state<>'offered' or not public.pokemon_compatible(proposal.offered,card) then return false; end if;
  end if;
  if public.pokemon_trade_rank(card) is null then return false; end if;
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
