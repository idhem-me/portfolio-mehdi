import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
test("Pokemon album is private to the authenticated owner", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('11111111-1111-4111-8111-111111111111'), ('22222222-2222-4222-8222-222222222222');
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('is_anonymous',current_setting('test.anonymous')::boolean)$$;
 grant usage on schema auth to authenticated;`);
    await db.exec(
      await readFile(
        new URL(
          "../supabase/migrations/20261219125712_pokemon_albums.sql",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await db.exec(
      `set role authenticated;set test.uid='11111111-1111-4111-8111-111111111111';set test.anonymous='false';`,
    );
    const write = `insert into public.pokemon_albums(album) values ('{"counts":{"25":1},"since":1,"spent":1}') returning revision`;
    assert.equal((await db.query(write)).rows[0].revision, 1);
    const update =
      "update public.pokemon_albums set revision=2 where revision=1 returning revision";
    assert.equal((await db.query(update)).rows.length, 1);
    assert.equal((await db.query(update)).rows.length, 0);
    await db.exec("set test.uid='22222222-2222-4222-8222-222222222222'");
    const read = "select * from public.pokemon_albums";
    assert.equal((await db.query(read)).rows.length, 0);
    assert.equal(
      (
        await db.query(
          "update public.pokemon_albums set revision=3 returning revision",
        )
      ).rows.length,
      0,
    );
    await db.exec("set test.anonymous='true'");
    await assert.rejects(db.query(write), /row-level security/);
    await db.exec("reset role; set role anon");
    await assert.rejects(db.query(read), /permission denied/);
  } finally {
    await db.close();
  }
});
