import { describe } from "./album";
import styles from "../(site)/playground/pokemon-collection/prototype.module.css";
import Image from "next/image";
import { UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import type { PokemonEntry } from "@/features/pokemon/data";

export type Identity = { name: string | null; avatar: number | null };
export type Catalogue = Map<number, PokemonEntry>;
export function Avatar({
  id,
  byId,
  large = false,
  tile = false,
}: {
  id?: number | null;
  byId: Catalogue;
  large?: boolean;
  tile?: boolean;
}) {
  const entry = id ? byId.get(Math.abs(id)) : undefined;
  const src = id && id < 0 ? entry?.shiny : entry?.sprite;
  const rank = entry && describe(entry).rank;
  const foil = id && id < 0 ? "vortex" : rank && rank >= 4 ? "prism" : null;
  const size = tile ? 96 : large ? 64 : 32;
  return (
    <span
      aria-hidden
      data-avatar={src ? id : "neutral"}
      data-rank={rank}
      data-secret={entry?.dexId || undefined}
      data-shiny={Number(id) < 0}
      className={
        styles.avatar +
        " relative isolate inline-grid [container-type:inline-size] shrink-0 place-items-center overflow-hidden bg-muted text-muted-foreground ring-1 ring-border " +
        (tile
          ? "size-full rounded-xl"
          : large
            ? "size-16 rounded-full"
            : "size-8 rounded-full")
      }
    >
      {src && entry?.dexId ? (
        <span className={styles.secretFoil} data-shiny={Number(id) < 0} />
      ) : (
        src && foil && <span className={styles.foil} data-still={foil} />
      )}
      {src ? (
        <Image
          alt=""
          unoptimized
          src={"/pokemon/" + src}
          width={size}
          height={size}
          className="size-full object-contain [image-rendering:pixelated]"
        />
      ) : (
        <UserRound size={size / 2} />
      )}
    </span>
  );
}
export function Player({
  person,
  byId,
}: {
  person: Identity;
  byId: Catalogue;
}) {
  const t = useTranslations("pokemonDemo.profile");
  return (
    <span className="inline-flex max-w-full min-w-0 items-center gap-2 align-middle text-sm font-medium">
      <Avatar id={person.avatar} byId={byId} />
      <bdi className="truncate">{person.name || t("player")}</bdi>
    </span>
  );
}
