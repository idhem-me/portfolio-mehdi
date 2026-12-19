import { generationLimit, inRotation } from "./rotation";
import "server-only";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { securityDb } from "@/lib/security/database";
import catalogue from "@/features/pokemon/catalogue.json";
import { collectionEntries, validAlbumKey } from "@/features/pokemon/forms";
import { draw, drawPacks, stock } from "./album";

export const tradesEnabled = () =>
  process.env.POKEMON_TRADES_ENABLED === "true";
const positive = z.number().int().positive();
export const albumSchema = z
  .object({
    since: positive,
    spent: z.number().int().nonnegative(),
    bonus: z.number().int().nonnegative().optional(),
    counts: z.record(z.string().refine(validAlbumKey), positive),
  })
  .strict();
const command = z
  .object({
    owner: z.uuid(),
    revision: z.number().int().positive(),
    kind: z.enum(["pack", "gift", "god", "bonus"]),
    generation: z.number().int().min(1).max(generationLimit),
    quantity: z.union([z.literal(1), z.literal(10)]),
  })
  .strict();

const entries = collectionEntries(
  catalogue.map(({ id, generation, types, sprite, shiny, slug }) => ({
    id,
    generation,
    types,
    sprite,
    shiny,
    name: slug,
  })),
  process.env.POKEMON_FORMS_ENABLED === "true",
  (file) => existsSync(join(process.cwd(), "public/pokemon", file)),
  (key) => key,
).filter((entry) => inRotation(entry.id));

export async function play(owner: string, body: unknown) {
  const parsed = command.safeParse(body);
  if (!parsed.success || parsed.data.owner !== owner) return null;
  if (parsed.data.kind === "god" && parsed.data.quantity !== 1) return null;
  const { revision, kind, generation, quantity } = parsed.data;
  const table = securityDb().from("pokemon_albums");
  const { data } = await table
    .select("album")
    .eq("owner_id", owner)
    .eq("managed", true)
    .eq("revision", revision)
    .maybeSingle();
  if (!data) return null;
  const album = albumSchema.parse(data.album);
  if (kind === "pack" && stock(album, Date.now()) < quantity) return null;
  const result =
    kind === "bonus"
      ? { album: { ...album, bonus: (album.bonus ?? 0) + 20 }, cards: [] }
      : kind === "gift" || kind === "god"
        ? draw(entries, generation, album, kind === "god" ? "god" : true)
        : drawPacks(entries, generation, album, quantity);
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
