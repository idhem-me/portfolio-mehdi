import { inRotation } from "./rotation";
import "server-only";
import { z } from "zod";
import { securityDb } from "@/lib/security/database";

import { tradesEnabled } from "./inventory-server";

const id = z.uuid();
const card = z.number().int().refine(inRotation);
const ack = z.enum(["copy", "variant", "last"]);
const nickname = z
  .string()
  .trim()
  .min(2)
  .max(24)
  .regex(/^[\p{L}\p{M}\p{N} _.-]+$/u);
export const profileRequest = z
  .object({
    owner: id,
    revision: z.number().int().positive(),
  })
  .and(
    z.discriminatedUnion("op", [
      z.object({ op: z.literal("inbox") }),
      z.object({
        op: z.literal("profile"),
        value: nickname,
        avatar: card.nullable(),
      }),
    ]),
  );
const command = z.intersection(
  z.object({ owner: id, revision: z.number().int().positive() }),
  z.discriminatedUnion("op", [
    z.object({ op: z.literal("inbox") }),
    z.object({ op: z.literal("market") }),
    z.object({
      op: z.literal("sell"),
      card,
      ack,
      amount: z.number().int().min(1).max(1000000),
    }),
    z.object({
      op: z.literal("bid"),
      ref: id,
      amount: z.number().int().min(1).max(2147483647),
    }),
    z.object({
      op: z.literal("join"),
      value: nickname,
    }),
    z.object({
      op: z.literal("profile"),
      value: nickname,
      avatar: card.nullable(),
    }),
    z.object({ op: z.literal("rotate") }),
    z.object({
      op: z.literal("invite"),
      value: z.string().regex(/^[A-F0-9]{12}$/),
    }),
    z.object({ op: z.enum(["accept", "remove", "block", "unblock"]), ref: id }),
    z.object({ op: z.enum(["offer", "answer"]), ref: id, card, ack }),
    z.object({ op: z.enum(["decline", "cancel"]), ref: id }),
    z.object({ op: z.literal("confirm"), ref: id, ack }),
  ]),
);

export async function trade(actor: string, input: unknown) {
  const parsed = command.safeParse(input);
  if (!tradesEnabled() || !parsed.success || parsed.data.owner !== actor)
    return null;
  const db = securityDb();
  const body = parsed.data;
  const { op, revision: expected } = body;
  // An old offer may have been created before the rotation changed.
  if (body.op === "answer" || body.op === "confirm") {
    const { data: offer } = await db
      .from("pokemon_offers")
      .select("offered,requested")
      .eq("id", body.ref)
      .eq(body.op === "answer" ? "partner" : "proposer", actor)
      .maybeSingle();
    if (
      !offer ||
      !inRotation(offer.offered) ||
      (body.op === "confirm" && !inRotation(offer.requested))
    )
      return null;
  }
  async function execute() {
    switch (body.op) {
      case "profile":
        return db.rpc("pokemon_save_profile", {
          actor,
          expected,
          nickname_input: body.value,
          portrait: body.avatar,
        });
      case "sell":
        return db.rpc("pokemon_list_card", {
          actor,
          expected,
          item: body.card,
          amount: body.amount,
          ack: body.ack,
        });
      case "bid":
        return db.rpc("pokemon_bid", {
          actor,
          expected,
          ref: body.ref,
          amount: body.amount,
        });
      case "market":
      case "inbox":
        return { data: true, error: null };
      case "confirm":
        return db.rpc("pokemon_confirm", {
          actor,
          ref: body.ref,
          ack: body.ack,
          expected,
        });
      case "offer":
      case "answer":
      case "decline":
      case "cancel":
        return db.rpc("pokemon_propose", {
          actor,
          op,
          ref: body.ref,
          card: "card" in body ? body.card : null,
          ack: "ack" in body ? body.ack : null,
          expected,
        });
      default:
        return db.rpc("pokemon_friend", {
          actor,
          op,
          link_id: "ref" in body ? body.ref : null,
          val: "value" in body ? body.value : null,
        });
    }
  }
  const result = await execute();
  if (result.error) return null;
  const market = op === "sell" || op === "bid" || op === "market";
  const { data, error } = await db.rpc(
    market ? "pokemon_market" : "pokemon_inbox",
    { actor },
  );
  if (error || !data) return null;
  const offers = data.offers?.filter(
    (item: { offered: number; requested: number | null }) =>
      inRotation(item.offered) &&
      (item.requested === null || inRotation(item.requested)),
  );
  return { ...data, offers, ok: result.data === true };
}
