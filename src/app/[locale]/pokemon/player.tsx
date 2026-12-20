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
}: {
  id?: number | null;
  byId: Catalogue;
  large?: boolean;
}) {
  const entry = id ? byId.get(Math.abs(id)) : undefined;
  const src = id && id < 0 ? entry?.shiny : entry?.sprite;
  const size = large ? 64 : 32;
  return (
    <span
      aria-hidden
      data-avatar={src ? id : "neutral"}
      className={
        "inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-muted-foreground ring-1 ring-border " +
        (large ? "size-16" : "size-8")
      }
    >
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
