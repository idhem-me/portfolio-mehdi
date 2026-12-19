import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
const ids=[1,2,3].map(n=>n+"0000000-0000-4000-8000-000000000000");
const [a,b,c]=ids;
async function setup(t){
 const db=new PGlite();
 t.after(()=>db.close());
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select '{"is_anonymous":false}'::jsonb$$;
 grant usage on schema auth to authenticated;
 insert into auth.users values ${ids.map(id=>"('"+id+"')").join(",")};`);
 for(const name of ["20261219125712_pokemon_albums","20261220000100_pokemon_managed_albums"]){
 await db.exec(await readFile(new URL("../supabase/migrations/"+name+".sql",import.meta.url),"utf8"));
 }
 await db.exec(`insert into public.pokemon_albums(owner_id,album,managed) select id,'{"since":1,"spent":0,"counts":{"25":1,"-25":1,"4":2,"1":1}}',true from auth.users;`);
 return db;
}
test("a managed owner retains read access but cannot replace counts",async t=>{
 const db=await setup(t);
 await db.exec(`set role authenticated;set test.uid='${a}'`);
 assert.equal((await db.query("select * from pokemon_albums")).rows.length,1);
 assert.equal((await db.query("update pokemon_albums set revision=7 returning revision")).rows.length,0);
 await assert.rejects(db.exec("update pokemon_albums set managed=false"));
});
