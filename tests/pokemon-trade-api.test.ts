import { specialEntries } from "../src/features/pokemon/appearances";
import { test } from "node:test";
import assert from "node:assert/strict";
import { play } from "../src/app/[locale]/pokemon/inventory-server";
import { trade } from "../src/app/[locale]/pokemon/trade-server";
const owner = "10000000-0000-4000-8000-000000000000";
const other = "20000000-0000-4000-8000-000000000000";

test("account commands are owner-bound, server-generated and revision-checked", async (t) => {
  process.env.SUPABASE_URL = "https://test.invalid";
  process.env.SUPABASE_SECRET_KEY = "test-key";
  process.env.POKEMON_TRADES_ENABLED = "true";
  const album = { since: Date.now(), spent: 0, coins: 1000, counts: {} };

  const calls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string, init: RequestInit) => {
      const url = new URL(input);
      assert.equal(url.host, "test.invalid");
      calls.push(url.pathname);
      if (url.pathname.includes("/rpc/")) {
        const body = JSON.parse(String(init.body));
        assert.equal(body.actor, owner);
        if (url.pathname.endsWith("/pokemon_inbox"))
          return Response.json({ album, revision: 2 });
        assert.equal(body.link_id, null);
        assert.equal(body.val, "Alex");
        return Response.json(true);
      }
      assert.equal(url.searchParams.get("owner_id"), "eq." + owner);
      assert.equal(url.searchParams.get("managed"), "eq.true");
      assert.equal(url.searchParams.get("revision"), "eq.1");
      if (init.method === "PATCH") {
        const body = JSON.parse(String(init.body));
        assert.equal(body.revision, 2);
        assert.equal(body.album.spent, 1);
        assert.equal(body.album.coins, 1000);
        assert.equal(Object.keys(body.album.counts).length, 6);
        return Response.json([{ revision: 2 }]);
      }
      return Response.json([{ album }]);
    },
  );
  const sale = {
    owner,
    revision: 1,
    op: "sell",
    amount: 10,
    card: -25,
    ack: "variant",
  };
  for (const payload of [
    { ...sale, amount: 0 },
    { ...sale, amount: 2.5 },
    { ...sale, card: 387 },
    { ...sale, owner: other },
    { ...sale, op: "bid", ref: "invalid" },
  ]) {
    assert.equal(await trade(owner, payload), null);
  }
  const pack = { owner, revision: 1, kind: "pack", generation: 2, quantity: 1 };
  assert.equal(await play(other, pack), null);
  for (const kind of ["pack", "gift", "god", "bonus", "refill"])
    assert.equal(await play(owner, { ...pack, kind, generation: 4 }), null);
  for (const card of [387, -1025, 10001])
    assert.equal(
      await trade(owner, {
        owner,
        revision: 1,
        op: "offer",
        ref: other,
        card,
        ack: "last",
      }),
      null,
    );
  assert.equal(await play(owner, { ...pack, counts: { 25: 100 } }), null);
  const join = { owner, op: "join", revision: 2, value: "Alex" };
  assert.equal(await trade(other, join), null);
  assert.equal(
    await trade(owner, { ...join, op: "offer", ref: other, card: 1 }),
    null,
  );
  assert.equal(await play(owner, { ...pack, kind: "god", quantity: 10 }), null);
  assert.equal(
    await play(owner, { ...pack, kind: "refill", coins: 9999 }),
    null,
  );
  const profile = { ...join, op: "profile", avatar: -25 };
  for (const payload of [
    { ...profile, owner: other },
    { ...profile, value: "user@example.org" },
    { ...profile, avatar: 387 },
    { ...profile, avatar: 0 },
  ]) {
    assert.equal(await trade(owner, payload), null);
  }
  assert.equal(calls.length, 0);
  const result = await play(owner, pack);
  assert.equal(result?.cards.length, 6);
  assert.equal((await trade(owner, join))?.ok, true);
  assert.equal(calls.length, 4);
  for (const kind of ["god", "gift"])
    assert.equal(await play(owner, { ...pack, kind }), null);
  process.env.POKEMON_TRADES_ENABLED = "false";
  assert.equal(await trade(owner, join), null);
  assert.equal(calls.length, 4);
});

import { setup, installMarket } from "./helpers/pokemon-db.mjs";
import { describe as describeCard } from "../src/app/[locale]/pokemon/album";
import catalogue from "../src/features/pokemon/catalogue.json";
import { forms } from "../src/features/pokemon/forms";

test("database ranks match the full card catalogue including forms", async (t) => {
  const db = await setup(t);
  await installMarket(db);
  const cards = [
    ...specialEntries(
      catalogue.map((row) => ({ ...row, name: row.slug })),
      3,
      (k) => k,
    ).filter((c) => c.dexId),
    ...catalogue.map((entry) => ({ ...entry, name: entry.slug })),
    ...forms.map((entry) => ({ ...entry, name: entry.slug })),
  ];
  const { rows } = await db.query<{ id: number; rank: number }>(
    "select id,pokemon_trade_rank(id) as rank from unnest($1::int[]) as id",
    [cards.map((c) => c.id)],
  );
  assert.deepEqual(
    rows,
    cards.map((c) => ({ id: c.id, rank: describeCard(c).rank })),
  );
});

test("managed resale recomputes proceeds and checks revision, owner and stock", async (t) => {
  process.env.SUPABASE_URL = "https://test.invalid";
  process.env.SUPABASE_SECRET_KEY = "test-key";
  const album = { since: 1, spent: 0, coins: 15, counts: { "1": 3, "-1": 2 } };
  let writes = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string, init: RequestInit) => {
      const url = new URL(input);
      assert.equal(url.host, "test.invalid");
      assert.equal(url.searchParams.get("owner_id"), "eq." + owner);
      assert.equal(url.searchParams.get("managed"), "eq.true");
      if (url.searchParams.get("revision") !== "eq.2") return Response.json([]);
      if (init.method === "PATCH") {
        writes++;
        assert.deepEqual(JSON.parse(String(init.body)), {
          revision: 3,
          album: { ...album, coins: 1035, counts: { "1": 1, "-1": 1 } },
        });
        return Response.json([{ revision: 3 }]);
      }
      return Response.json([{ album }]);
    },
  );
  const sale = {
    kind: "duplicates",
    owner,
    revision: 2,
    selection: { "1": 2, "-1": 1 },
  };
  for (const payload of [
    { ...sale, owner: other },
    { ...sale, coins: 5000 },
    { ...sale, revision: 1 },
    { ...sale, selection: { "1": 3 } },
  ])
    assert.equal(await play(owner, payload), null);
  assert.equal((await play(owner, sale))?.album.coins, 1035);
  assert.equal(writes, 1);
});
