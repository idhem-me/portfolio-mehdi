import { speciesLimit, inRotation, generationLimit } from "./rotation";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { Suspense } from "react";
import { collectionHost } from "@/features/pokemon/domain";
import { specialEntries } from "@/features/pokemon/appearances";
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
  icons: {
    icon: {
      url: "/pokemon/pokeball/favicon.png",
      type: "image/png",
      sizes: "160x160",
    },
    apple: {
      url: "/pokemon/pokeball/apple-touch-icon.png",
      type: "image/png",
      sizes: "180x180",
    },
  },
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
  const entries = specialEntries(base, generationLimit, (key) => t(key));
  return (
    <PokemonApp
      localOffers={isLocalGamePreview}
      trading={tradesEnabled()}
      animations={[...localAnimations(false), ...localAnimations(true)]}
      entries={entries}
    />
  );
}
