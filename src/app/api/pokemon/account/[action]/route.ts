import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { collectionHost, collectionOrigin } from "@/features/pokemon/domain";
import { authClient, supabaseConfigured } from "@/features/tetris/server/auth";
import {
  googleDisplayName,
  googleIdentity,
} from "@/features/tetris/auth/identity";

const endpoint = "/api/pokemon/account";
const positive = z.number().int().positive();
const album = z
  .object({
    since: positive,
    spent: z.number().int().nonnegative(),
    bonus: z.number().int().nonnegative().optional(),
    counts: z.record(
      z
        .string()
        .regex(/^-?[1-9]\d{0,3}$/)
        .refine((k) => Math.abs(Number(k)) <= 1025),
      positive,
    ),
  })
  .strict();
const payload = z.object({
  album,
  revision: z.number().int().nonnegative(),
  owner: z.uuid(),
});
type Context = { params: Promise<{ action: string }> };
async function handle(request: NextRequest, { params }: Context) {
  if (request.headers.get("host") !== collectionHost)
    return new NextResponse(null, { status: 404 });
  if (
    request.method === "POST" &&
    request.headers.get("origin") !== collectionOrigin
  )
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
        collectionOrigin + "/" + (error ? "?auth=error" : ""),
        303,
      ),
    );
  if (request.method === "GET") {
    if (action === "login") {
      const { data, error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: collectionOrigin + endpoint + "/callback",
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
  if (action !== "album") return json({}, 404);
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user || !googleIdentity(user))
    return json({ user: null }, request.method === "GET" ? 200 : 401);
  const table = client.from("pokemon_albums");
  if (request.method === "GET") {
    const { data, error } = await table
      .select("album,revision")
      .eq("owner_id", user.id)
      .maybeSingle();
    if (error || (data && !album.safeParse(data.album).success))
      return json({ error: true }, 503);
    return json({
      user: { id: user.id, name: googleDisplayName(user.user_metadata) },
      album: data?.album,
      revision: data?.revision ?? 0,
    });
  }
  if (Number(request.headers.get("content-length")) > 65536)
    return json({}, 413);
  const parsed = payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.owner !== user.id) return json({}, 400);
  const { revision, album: next } = parsed.data;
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
