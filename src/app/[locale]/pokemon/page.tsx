import { speciesLimit, inRotation } from "./rotation";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { Suspense } from "react";
import { collectionHost } from "@/features/pokemon/domain";
import { collectionEntries } from "@/features/pokemon/forms";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { isLocalGamePreview } from "@/lib/game-publication";
import { getPokemon } from "@/features/pokemon/data";
import { tradesEnabled } from "./inventory-server";
import PokemonApp from "./pokemon-app";

export const instant = false;
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export const metadata = {
  title: "Pokémon",
  robots: { index: false, follow: false },
};

function localAnimations(shiny: boolean) {
  const folder = join(
    process.cwd(),
    "public/pokemon/animated",
    shiny ? "shiny" : "normal",
  );
  try {
    return readdirSync(folder)
      .filter((name) => /^[1-9]\d{0,3}\.gif$/.test(name))
      .map((name) => Number.parseInt(name, 10))
      .filter((id) => inRotation(id))
      .map((id) => (shiny ? -id : id));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export default function PokemonPage(props: {
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <CollectionPage {...props} />
    </Suspense>
  );
}
async function CollectionPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  if (!isLocalGamePreview && (await headers()).get("host") !== collectionHost)
    notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const base = Array.from({ length: speciesLimit }, (_, i) =>
    getPokemon(String(i + 1), locale)!,
  );
  const t = await getTranslations({ locale, namespace: "pokemonDemo" });
  const entries = collectionEntries(
    base,
    process.env.POKEMON_FORMS_ENABLED === "true",
    (path) => existsSync(join(process.cwd(), "public/pokemon", path)),
    (key) => t(key),
  );
  return (
    <PokemonApp
      trading={tradesEnabled()}
      animations={[...localAnimations(false), ...localAnimations(true)]}
      entries={entries.filter((e) => inRotation(e.id))}
    />
  );
}
