import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
const ids = [1, 2, 3].map((n) => n + "0000000-0000-4000-8000-000000000000");
export { ids };
export async function setup(t) {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select '{"is_anonymous":false}'::jsonb$$;
 grant usage on schema auth to authenticated;
 insert into auth.users values ${ids.map((id) => "('" + id + "')").join(",")};`);
  for (const name of [
    "20261219125712_pokemon_albums",
    "20261219202059_pokemon_managed_albums",
    "20261219202104_pokemon_friends",
    "20261219202109_pokemon_offers",
    "20261219202115_pokemon_transfer",
  ]) {
    await db.exec(
      await readFile(
        new URL("../../supabase/migrations/" + name + ".sql", import.meta.url),
        "utf8",
      ),
    );
  }
  await db.exec(
    `insert into public.pokemon_albums(owner_id,album,managed) select id,'{"since":${Date.now()},"spent":0,"counts":{"25":1,"-25":1,"4":2,"1":1}}',true from auth.users;`,
  );
  return db;
}

// PGlite does not include pg_cron. Invoke the same settlement function explicitly.
export async function installMarket(db) {
  const sql = await readFile(
    new URL(
      "../../supabase/migrations/20261219235632_pokemon_market.sql",
      import.meta.url,
    ),
    "utf8",
  );
  await db.exec(sql.split("create extension if not exists pg_cron;")[0]);
  await db.exec(
    await readFile(
      new URL(
        "../../supabase/migrations/20261220120000_pokemon_special_cards.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      new URL(
        "../../supabase/migrations/20261220150000_pokemon_profiles.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      new URL(
        "../../supabase/migrations/20261220203839_pokemon_hoenn.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
}
