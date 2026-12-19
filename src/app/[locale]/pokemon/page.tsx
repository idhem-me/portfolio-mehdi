import { readdirSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { isLocalGamePreview } from "@/lib/game-publication";
import { getPokemon } from "@/features/pokemon/data";
import PokemonApp from "./pokemon-app";

export const instant = false;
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
      .filter((id) => id <= 1025)
      .map((id) => (shiny ? -id : id));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export default async function PokemonPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  if (!isLocalGamePreview) notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const entries = Array.from({ length: 1025 }, (_, i) =>
    getPokemon(String(i + 1), locale)!,
  );
  return (
    <PokemonApp
      animations={[...localAnimations(false), ...localAnimations(true)]}
      entries={entries}
    />
  );
}
