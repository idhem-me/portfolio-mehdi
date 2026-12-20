import { trade, profileRequest } from "@/app/[locale]/pokemon/trade-server";
import { NextRequest, NextResponse } from "next/server";
import { securityDb } from "@/lib/security/database";
import {
  albumSchema as album,
  play,
  tradesEnabled,
} from "@/app/[locale]/pokemon/inventory-server";
import { z } from "zod";
import { isLocalGamePreview } from "@/lib/game-publication";
import {
  collectionHost,
  collectionOrigin,
  localCollectionOrigin,
} from "@/features/pokemon/domain";
import { authClient, supabaseConfigured } from "@/features/tetris/server/auth";
import { googleIdentity } from "@/features/tetris/auth/identity";

const endpoint = "/api/pokemon/account";
const payload = z.object({
  album,
  revision: z.number().int().nonnegative(),
  owner: z.uuid(),
});
type Context = { params: Promise<{ action: string }> };
async function handle(request: NextRequest, { params }: Context) {
  const host = request.headers.get("host");
  const local =
    isLocalGamePreview &&
    host === "localhost:3000" &&
    request.nextUrl.protocol === "http:";
  const origin = local ? localCollectionOrigin : collectionOrigin;
  if (!local && host !== collectionHost)
    return new NextResponse(null, { status: 404 });
  if (request.method === "POST" && request.headers.get("origin") !== origin)
    return new NextResponse(null, { status: 403 });
  if (!supabaseConfigured())
    return NextResponse.json({ error: true }, { status: 503 });
  const { action } = await params;
  const { client, apply } = authClient(request, endpoint);
  const json = (body: unknown, status = 200) =>
    apply(NextResponse.json(body, { status }));
  const home = (error = false) =>
    apply(
      NextResponse.redirect(
        origin + (local ? "/pokemon" : "/") + (error ? "?auth=error" : ""),
        303,
      ),
    );
  if (request.method === "GET") {
    if (action === "login") {
      const { data, error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: origin + endpoint + "/callback",
          skipBrowserRedirect: true,
        },
      });
      return error || !data.url
        ? home(true)
        : apply(NextResponse.redirect(data.url, 303));
    }
    if (action === "callback") {
      const code = request.nextUrl.searchParams.get("code");
      if (!code) return home(true);
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      return home(!!error || !googleIdentity(data.user));
    }
  } else if (action === "logout") {
    const { error } = await client.auth.signOut({ scope: "local" });
    return json({ ok: !error }, error ? 503 : 200);
  }
  if (!["album", "play", "trade", "profile"].includes(action))
    return json({}, 404);
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user || !googleIdentity(user))
    return json({ user: null }, request.method === "GET" ? 200 : 401);
  if (Number(request.headers.get("content-length")) > 65536)
    return json({}, 413);
  if (action === "profile") {
    if (request.method !== "POST") return json({}, 405);
    const parsed = profileRequest.safeParse(
      await request.json().catch(() => null),
    );
    if (!parsed.success || parsed.data.owner !== user.id) return json({}, 400);
    const body = parsed.data;
    const { data, error } = await client.rpc("pokemon_my_profile", {
      expected: body.revision,
      editing: body.op === "profile",
      nickname_input: body.op === "profile" ? body.value : null,
      portrait: body.op === "profile" ? body.avatar : null,
    });
    if (error || !data || !album.safeParse(data.album).success)
      return json({}, 503);
    return json({ ...data, links: [], offers: [] });
  }
  if (action === "trade") {
    if (request.method !== "POST" || !tradesEnabled()) return json({}, 404);
    const result = await trade(user.id, await request.json().catch(() => null));
    return result ? json(result) : json({}, 400);
  }
  if (action === "play") {
    if (request.method !== "POST") return json({}, 405);
    const result = await play(user.id, await request.json().catch(() => null));
    return result ? json(result) : json({}, 409);
  }
  const enabled = tradesEnabled();
  const table = client.from("pokemon_albums");
  if (request.method === "GET") {
    const { data, error } = await table
      .select("*")
      .eq("owner_id", user.id)
      .maybeSingle();
    if (error || (data && !album.safeParse(data.album).success))
      return json({ error: true }, 503);
    // Enrollment takes the same row lock as legacy saves. A stale revision must reload.
    if (enabled && data && !data.managed) {
      const { data: joined } = await securityDb()
        .from("pokemon_albums")
        .update({ managed: true })
        .eq("owner_id", user.id)
        .eq("revision", data.revision)
        .select("revision")
        .maybeSingle();
      if (!joined) return json({}, 409);
    }
    return json({
      trades: enabled,
      managed: enabled || !!data?.managed,
      user: { id: user.id },
      album: data?.album,
      revision: data?.revision ?? 0,
    });
  }

  const parsed = payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.owner !== user.id) return json({}, 400);
  const { revision, album: next } = parsed.data;
  if (enabled) {
    if (revision !== 0) return json({}, 409);
    const count = Object.values(next.counts).reduce((sum, n) => sum + n, 0);
    if (
      next.since > Date.now() + 300000 ||
      next.since < 1_600_000_000_000 ||
      next.spent > 1_000_000 ||
      (next.bonus ?? 0) > 1_000_000 ||
      count > 5_000_000
    )
      return json({}, 400);
    const { data, error } = await securityDb()
      .from("pokemon_albums")
      .insert({ owner_id: user.id, managed: true, album: next })
      .select("revision")
      .maybeSingle();
    return data ? json(data) : json({}, error?.code === "23505" ? 409 : 503);
  }
  const write =
    revision === 0
      ? table.insert({ album: next })
      : table
          .update({ album: next, revision: revision + 1 })
          .eq("owner_id", user.id)
          .eq("revision", revision);
  const { data, error } = await write.select("revision").maybeSingle();
  if (error || !data)
    return json({ error: true }, error && error.code !== "23505" ? 503 : 409);
  return json(data);
}
export const GET = handle;
export const POST = handle;
