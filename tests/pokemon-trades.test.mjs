import test from "node:test";
import assert from "node:assert/strict";
import { ids, setup } from "./helpers/pokemon-db.mjs";
const [a, b, c] = ids;
test("a managed owner retains read access but cannot replace counts", async (t) => {
  const db = await setup(t);
  await db.exec(`set role authenticated;set test.uid='${a}'`);
  assert.equal((await db.query("select * from pokemon_albums")).rows.length, 1);
  assert.equal(
    (await db.query("update pokemon_albums set revision=7 returning revision"))
      .rows.length,
    0,
  );
  await assert.rejects(db.exec("update pokemon_albums set managed=false"));
});
async function friend(db, actor, op, link = null, value = null) {
  return (
    await db.query("select pokemon_friend($1,$2,$3,$4) as ok", [
      actor,
      op,
      link,
      value,
    ])
  ).rows[0].ok;
}
async function pair(db) {
  await db.exec("set role service_role");
  for (const [i, id] of ids.entries())
    assert.ok(await friend(db, id, "join", null, "Player" + i));
  const code = (
    await db.query("select code from pokemon_players where player=$1", [b])
  ).rows[0].code;
  assert.ok(await friend(db, a, "invite", null, code));
  const link = (await db.query("select id from pokemon_links")).rows[0].id;
  return { code, link };
}
test("private invitations, code rotation, removal, blocking and rate limit", async (t) => {
  const db = await setup(t);
  const { code, link } = await pair(db);
  assert.equal(await friend(db, a, "accept", link), false);
  assert.equal(await friend(db, c, "accept", link), false);
  assert.ok(await friend(db, b, "accept", link));
  assert.ok(await friend(db, b, "rotate"));
  assert.equal(await friend(db, c, "invite", null, code), false);
  assert.ok(await friend(db, a, "block", link));
  assert.equal(await friend(db, b, "unblock", link), false);
  assert.ok(await friend(db, a, "unblock", link));
  const current = (
    await db.query("select code from pokemon_players where player=$1", [b])
  ).rows[0].code;
  for (let i = 0; i < 10; i++) await friend(db, c, "invite", null, "invalid");
  assert.equal(await friend(db, c, "invite", null, current), false);
  assert.ok(await friend(db, a, "invite", null, current));
  assert.ok(await friend(db, b, "remove", link));
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    await assert.rejects(db.query("select * from pokemon_players"));
    await assert.rejects(friend(db, a, "rotate"));
  }
});
async function inbox(db, id) {
  return (await db.query("select pokemon_inbox($1) as box", [id])).rows[0].box;
}
async function propose(db, id, op, ref, card = null, ack = null, revision = 1) {
  return (
    await db.query("select pokemon_propose($1,$2,$3,$4,$5,$6) as ok", [
      id,
      op,
      ref,
      card,
      ack,
      revision,
    ])
  ).rows[0].ok;
}
test("consent is required for last copies and private offers expire or close on blocking", async (t) => {
  const db = await setup(t);
  const { link } = await pair(db);
  assert.ok(await friend(db, b, "accept", link));
  assert.equal(await propose(db, a, "offer", link, 1, "copy"), false);
  assert.equal(await propose(db, a, "offer", link, 1), false);
  assert.ok(await propose(db, a, "offer", link, 1, "last"));
  const { offers } = await inbox(db, b);
  assert.equal(offers.length, 1);
  assert.equal((await inbox(db, c)).offers.length, 0);
  assert.equal(JSON.stringify(offers).includes(a), false);
  const id = offers[0].id;
  assert.equal(await propose(db, c, "answer", id, 4, "copy"), false);
  assert.equal(await propose(db, b, "answer", id, -25, "copy"), false);
  assert.equal(await propose(db, b, "answer", id, -25, "variant"), false);
  assert.equal(await propose(db, b, "answer", id, 25, "variant"), false);
  assert.ok(await propose(db, b, "answer", id, 4, "copy"));
  assert.ok(await friend(db, b, "block", link));
  assert.equal((await inbox(db, a)).offers[0].status, "cancelled");
  assert.equal((await inbox(db, a)).links.length, 0);
});
async function deal(db) {
  const { link } = await pair(db);
  assert.ok(await friend(db, b, "accept", link));
  assert.ok(await propose(db, a, "offer", link, 1, "last"));
  const { id } = (await inbox(db, b)).offers[0];
  assert.ok(await propose(db, b, "answer", id, 4, "copy"));
  return id;
}
async function confirm(db, actor, ref, ack = "last", revision = 1) {
  return (
    await db.query("select pokemon_confirm($1,$2,$3,$4) as ok", [
      actor,
      ref,
      ack,
      revision,
    ])
  ).rows[0].ok;
}
test("confirmation commits once, removes the final copy and preserves totals", async (t) => {
  const db = await setup(t);
  const ref = await deal(db);
  for (const id of [b, c]) assert.equal(await confirm(db, id, ref), false);
  assert.equal(await confirm(db, a, ref, "copy"), false);
  assert.equal(await confirm(db, a, ref, "last", 5), false);
  assert.ok(await confirm(db, a, ref));
  assert.ok(await confirm(db, a, ref));
  const first = await inbox(db, a),
    second = await inbox(db, b);
  assert.equal(first.revision, 2);
  assert.equal(second.revision, 2);
  assert.equal(first.offers[0].status, "completed");
  assert.deepEqual(first.album.counts, { 25: 1, "-25": 1, 4: 3 });
  assert.deepEqual(second.album.counts, { 25: 1, "-25": 1, 4: 1, 1: 2 });
});
test("no silent loss when another trade consumed the extra copy", async (t) => {
  const db = await setup(t);
  const id = await deal(db);
  await db.query(
    "update pokemon_albums set album=jsonb_set(album,'{counts,4}','1'),revision=revision+1 where owner_id=$1",
    [b],
  );
  assert.equal(await confirm(db, a, id), false);
  assert.equal((await inbox(db, b)).offers[0].status, "unavailable");
  assert.equal((await inbox(db, a)).revision, 1);
});
test("a failed credit rolls back the first write, expiry prevents retry", async (t) => {
  const db = await setup(t);
  const id = await deal(db);
  await db.exec(
    `reset role;alter table pokemon_albums add constraint fail_credit check(owner_id<>'${b}' or revision=1);set role service_role`,
  );
  await assert.rejects(confirm(db, a, id), /fail_credit/);
  assert.equal((await inbox(db, a)).revision, 1);
  assert.equal((await inbox(db, a)).offers[0].status, "answered");
  await db.exec("update pokemon_offers set expires=now()-interval '1 second'");
  assert.equal(await confirm(db, a, id), false);
  assert.equal((await inbox(db, b)).offers[0].status, "expired");
});
test("trade compatibility is checked on both answer and final confirmation", async (t) => {
  const db = await setup(t);
  const id = await deal(db);
  for (const [first, second, expected] of [
    [1, 4, true],
    [1, 25, false],
    [1, -4, false],
    [-4, 1, false],
    [-4, -150, true],
    [-25, -25, false],
    [150, 793, true],
    [150, 151, false],
    [-99999, -4, false],
  ]) {
    assert.equal(
      (await db.query("select pokemon_compatible($1,$2) ok", [first, second]))
        .rows[0].ok,
      expected,
    );
  }
  // Simulate an incompatible offer answered before the new rule.
  await db.query(
    "update pokemon_offers set requested=25,consent='variant' where id=$1",
    [id],
  );
  assert.equal(await confirm(db, a, id), false);
  assert.equal((await inbox(db, a)).revision, 1);
  assert.equal((await inbox(db, b)).revision, 1);
});
