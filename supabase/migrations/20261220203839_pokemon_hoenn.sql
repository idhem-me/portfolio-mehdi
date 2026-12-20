-- Preserve the existing function grants and auction constraint. Regional forms remain locked.
create or replace function public.pokemon_trade_rank(card int) returns int language sql immutable strict set search_path='' as $$
 select case when abs(card::bigint) in (30080,30081,30082,30083,30084,30085,30094,30095,30096,30097,30098,30148,30158,30160,30159,30001,30002,30003,30013,30014,30015) then 4
 when abs(card::bigint) in (30033,30195,30034,30035,30196,30036,30197,30198,30090,30073,30199,30304,30305,30278,30200,30037,30201,30279,30071,30038,30202,30203,30039,30280,30040,30041,30204,30205,30042,30206,30281,30043,30044,30282,30283,30045,30072,30046,30047,30284,30048,30049,30050,30051,30052,30053,30054,30055,30056,30057,30062,30063,30064,30065,30066,30067,30070,30074,30076,30077,30078,30079,30087,30089,30306,30307) then 5
 when abs(card::bigint) between 984 and 995 or abs(card::bigint) in (1005,1006,1007,1008,1009,1010,1020,1021,1022,1023) then 4
 else public.pokemon_base_rank(card) end
$$;
create or replace function public.pokemon_available_card(item int) returns boolean language sql immutable strict set search_path='' as $$
 select abs(item::bigint) between 1 and 386 or
 (abs(item::bigint)>=30000 and public.pokemon_trade_rank(item) is not null)
$$;
