import { generationLimit } from "./rotation";
import "server-only";
import { isLocalGamePreview } from "@/lib/game-publication";
import { specialEntries } from "@/features/pokemon/appearances";

import { z } from "zod";
import { securityDb } from "@/lib/security/database";
import catalogue from "@/features/pokemon/catalogue.json";
import { validAlbumKey } from "@/features/pokemon/forms";
import { sellDuplicates, bundles, purchase, drawPacks, stock } from "./album";

export const tradesEnabled = () =>
  process.env.POKEMON_TRADES_ENABLED === "true";
const positive = z.number().int().positive();
export const albumSchema = z
  .object({
    since: positive,
    spent: z.number().int().nonnegative(),
    claimedDay: z.number().int().nonnegative().optional(),
    coins: z.number().int().nonnegative().optional(),
    bonus: z.number().int().nonnegative().optional(),
    counts: z.record(z.string().refine(validAlbumKey), positive),
  })
  .strict();
const command = z
  .object({
    owner: z.uuid(),
    revision: z.number().int().positive(),
    kind: z.enum(["pack", "gift", "god", ...bundles, "refill"]),
    generation: z.number().int().min(1).max(generationLimit),
    quantity: z.union([z.literal(1), z.literal(10)]),
  })
  .strict()
  .or(
    z
      .object({
        owner: z.uuid(),
        revision: positive,
        kind: z.literal("duplicates"),
        selection: z.record(z.string().refine(validAlbumKey), positive),
      })
      .strict(),
  );

const entries = specialEntries(
  catalogue.map(({ id, generation, types, sprite, shiny, slug }) => ({
    id,
    generation,
    types,
    sprite,
    shiny,
    name: slug,
  })),
  generationLimit,
  (key) => key,
);
export async function play(owner: string, body: unknown) {
  const parsed = command.safeParse(body);
  if (!parsed.success || parsed.data.owner !== owner) return null;
  const action = parsed.data;
  const { revision, kind } = action;
  if (kind !== "duplicates" && kind !== "pack" && action.quantity !== 1)
    return null;
  if (!isLocalGamePreview && (kind === "gift" || kind === "god")) return null;
  const table = securityDb().from("pokemon_albums");
  const { data } = await table
    .select("album")
    .eq("owner_id", owner)
    .eq("managed", true)
    .eq("revision", revision)
    .maybeSingle();
  if (!data) return null;
  const album = albumSchema.parse(data.album);
  function execute() {
    if (action.kind === "duplicates") {
      const next = sellDuplicates(entries, album, action.selection);
      return next && { album: next, cards: [] };
    }
    const { generation, quantity, kind } = action;
    if (kind === "pack")
      return stock(album, Date.now()) < quantity
        ? null
        : drawPacks(entries, generation, album, quantity);
    return purchase(entries, generation, album, kind);
  }
  const result = execute();
  if (!result) return null;
  const next = albumSchema.parse(result.album);
  const { data: saved } = await table
    .update({ album: next, revision: revision + 1 })
    .eq("owner_id", owner)
    .eq("managed", true)
    .eq("revision", revision)
    .select("revision")
    .maybeSingle();
  if (!saved) return null;
  return {
    album: next,
    revision: saved.revision,
    cards: result.cards.map(({ entry, shiny, fresh }) => ({
      id: entry.id,
      shiny,
      fresh,
    })),
  };
}
