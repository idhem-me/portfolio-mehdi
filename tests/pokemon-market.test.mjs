import test from "node:test";
import assert from "node:assert/strict";
import { ids, setup, installMarket } from "./helpers/pokemon-db.mjs";

test("escrow, competing bids, refund, extension and one-time settlement", async (t) => {
  const db = await setup(t);
  await installMarket(db);
  const [a, b, c] = ids;
  const call = async (fn, ...args) =>
    (
      await db.query(
        "select pokemon_" +
          fn +
          "(" +
          args.map((_, i) => "$" + (i + 1)).join(",") +
          ") result",
        args,
      )
    ).rows[0].result;
  const view = (id) => call("market", id);
  await db.exec("set role authenticated");
  await assert.rejects(view(a));
  await assert.rejects(db.exec("select * from pokemon_auctions"));
  await db.exec("set role service_role");
  assert.equal(await call("list_card", a, 1, -25, 20, "copy"), false);
  assert.equal(await call("list_card", a, 1, -25, 20, "variant"), true);
  assert.equal(await call("list_card", a, 1, -25, 20, "variant"), false);
  const first = await view(a);
  assert.equal(first.album.counts["-25"], undefined);
  const ref = first.lots[0].id;
  assert.equal(await call("bid", a, 2, ref, 20), false);
  assert.equal(await call("bid", b, 1, ref, 21), false);
  const responses = await Promise.all(
    [b, c].map((id) => call("bid", id, 1, ref, 20)),
  );
  assert.deepEqual(responses, [true, false]);
  assert.equal((await view(b)).album.coins, 480);
  assert.equal(await call("bid", b, 2, ref, 21), false);
  await db.exec(
    "update pokemon_auctions set expires=now()+interval '10 seconds'",
  );
  assert.equal(await call("bid", c, 1, ref, 21), true);
  assert.equal((await view(b)).album.coins, 500);
  assert.ok((await view(b)).lots[0].participated);
  assert.ok(Date.parse((await view(c)).lots[0].expires) - Date.now() > 30000);
  assert.equal(await call("list_card", a, 2, 1, 600, "last"), true);
  const second = (await view(a)).lots.find((l) => l.card === 1);
  assert.equal(await call("bid", b, 3, second.id, 600), false);
  await db.exec(
    "update pokemon_auctions set expires=now()-interval '1 second'",
  );
  assert.equal(await call("bid", b, 3, ref, 22), false);
  await assert.rejects(db.exec("select pokemon_settle()"));
  await db.exec("reset role; select pokemon_settle(); select pokemon_settle()");
  assert.equal((await view(c)).album.coins, 479);
  assert.equal((await view(c)).album.counts["-25"], 2);
  assert.equal((await view(a)).album.coins, 521);
  assert.equal((await view(a)).album.counts["1"], 1);
  assert.equal((await view(b)).lots.length, 1);
  assert.equal(
    (await view(a)).lots.every((l) => l.settled),
    true,
  );
});

test("specials have their own trade rarity and can enter escrow only after release", async (t) => {
  const db = await setup(t);
  await installMarket(db);
  await db.exec(
    `update pokemon_albums set album=jsonb_set(album,'{counts,30034}','1');set role service_role`,
  );
  const check = await db.query(
    `select pokemon_compatible(30077,385) as primal, pokemon_compatible(-30078,-386) as shiny, pokemon_compatible(30001,384) as form, pokemon_available_card(-386) as hoenn, pokemon_available_card(387) as locked, pokemon_available_card(30174) as galar, pokemon_trade_rank(1023) as paradox`,
  );
  assert.deepEqual(check.rows, [
    {
      primal: true,
      shiny: true,
      form: true,
      hoenn: true,
      locked: false,
      galar: false,
      paradox: 4,
    },
  ]);
  const { rows } = await db.query(
    `select pokemon_compatible(30034,151) as ultra,pokemon_compatible(30034,144) as mismatch,pokemon_compatible(-30034,-25) as shiny,pokemon_available_card(30115) as locked,pokemon_list_card($1,1,30034,100,'last') as listed`,
    [ids[0]],
  );
  assert.deepEqual(rows, [
    { ultra: true, mismatch: false, shiny: true, locked: false, listed: true },
  ]);
});

test("avatar is owner-bound, private and removed on the last exact copy", async (t) => {
  const db = await setup(t);
  await installMarket(db);
  const [a, b] = ids;
  const rpc = async (fn, ...params) =>
    (
      await db.query(
        "select pokemon_" +
          fn +
          "(" +
          params.map((_, i) => "$" + (i + 1)).join(",") +
          ") result",
        params,
      )
    ).rows[0].result;
  const save = (avatar, rev = 1, name = "Alex") =>
    rpc("save_profile", a, rev, name, avatar);
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    await assert.rejects(save(25));
    await assert.rejects(rpc("inbox", a));
    await assert.rejects(db.exec("select * from pokemon_players"));
  }
  await db.exec("set role service_role");
  assert.equal(await save(150), false);
  assert.equal(await save(25, 2), false);
  assert.equal(await save(25), true);
  const { code } = (await rpc("inbox", a)).profile;
  assert.equal(await save(null), true);
  assert.equal((await rpc("inbox", a)).profile.avatar, null);
  assert.equal(await save(-25, 1, "Sam"), true);
  assert.deepEqual((await rpc("inbox", a)).profile, {
    code,
    avatar: -25,
    name: "Sam",
  });
  assert.equal(await rpc("list_card", a, 1, 4, 10, "copy"), true);
  const market = await rpc("market", b);
  assert.equal(market.profile, null);
  assert.equal(market.lots[0].avatar, -25);
  assert.equal(market.lots[0].name, "Sam");
  assert.ok(
    !JSON.stringify(market).includes(code) &&
      !JSON.stringify(market).includes(a),
  );
  assert.equal(await rpc("list_card", a, 2, -25, 20, "variant"), true);
  assert.equal((await rpc("inbox", a)).profile.avatar, null);
  assert.equal(await save(-25, 3), false);
  assert.equal((await rpc("market", b)).lots[0].avatar, null);
});

test("profile without trades is scoped to the signed-in Google player", async (t) => {
  const db = await setup(t);
  await installMarket(db);
  const [a, b] = ids;
  const read = async (edit = false) =>
    (
      await db.query("select pokemon_my_profile(1,$1,'Alex',25) as item", [
        edit,
      ])
    ).rows[0].item;
  await db.exec("set role anon");
  await assert.rejects(read());
  await db.exec(
    "reset role;update pokemon_albums set managed=false;set role authenticated;set test.uid='" +
      a +
      "'",
  );
  assert.equal(await read(), null);
  await db.exec(
    `reset role;create or replace function auth.jwt() returns jsonb language sql as $$select '{"is_anonymous":false,"app_metadata":{"provider":"google"}}'::jsonb$$;set role authenticated`,
  );
  assert.equal((await read(true)).profile.avatar, 25);
  await db.exec("set test.uid='" + b + "'");
  assert.equal((await read()).profile, null);
  await db.exec(
    "set test.uid='" +
      a +
      "';update pokemon_albums set album=album #- '{counts,25}',revision=2",
  );
  assert.equal((await read()).profile.avatar, null);
  assert.equal((await read(true)).ok, false);
});
