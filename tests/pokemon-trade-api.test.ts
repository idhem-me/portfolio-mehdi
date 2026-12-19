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
  const album = { since: Date.now(), spent: 0, counts: {} };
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
        assert.equal(Object.keys(body.album.counts).length, 5);
        return Response.json([{ revision: 2 }]);
      }
      return Response.json([{ album }]);
    },
  );
  const pack = { owner, revision: 1, kind: "pack", generation: 7, quantity: 1 };
  assert.equal(await play(other, pack), null);
  assert.equal(await play(owner, { ...pack, counts: { 25: 100 } }), null);
  const join = { owner, op: "join", revision: 2, value: "Alex" };
  assert.equal(await trade(other, join), null);
  assert.equal(
    await trade(owner, { ...join, op: "offer", ref: other, card: 1 }),
    null,
  );
  assert.equal(calls.length, 0);
  const result = await play(owner, pack);
  assert.equal(result?.cards.length, 5);
  assert.equal((await trade(owner, join))?.ok, true);
  assert.equal(calls.length, 4);
  process.env.POKEMON_TRADES_ENABLED = "false";
  assert.equal(await trade(owner, join), null);
  assert.equal(calls.length, 4);
});
