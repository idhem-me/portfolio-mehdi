"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import catalogue from "./appearances.json";
import type { PokemonEntry } from "./data";

const forms: Record<number, string[]> = catalogue;
const storage = "pokemon-appearances-v1";
type Picks = Record<number, string>;
const Preferences = createContext<{
  picks: Picks;
  choose: (id: number, slug: string) => void;
} | null>(null);
function restore(): Picks {
  try {
    const saved = JSON.parse(localStorage.getItem(storage) ?? "{}");
    return Object.fromEntries(
      Object.entries(forms)
        .filter(([id, options]) => options.includes(saved[id]))
        .map(([id]) => [id, saved[id]]),
    );
  } catch {
    return {};
  }
}
export function Appearances({ children }: { children: ReactNode }) {
  const [picks, set] = useState(restore);
  function choose(id: number, slug: string) {
    const next = { ...picks, [id]: slug };
    set(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      /* Session only */
    }
  }
  return (
    <Preferences.Provider value={{ picks, choose }}>
      {children}
    </Preferences.Provider>
  );
}
export function useAppearances() {
  return useContext(Preferences)?.picks;
}
export function spritePath(slug: string, shiny: boolean) {
  return `/pokemon/appearances/${shiny ? "shiny" : "normal"}/${slug}.png`;
}
export function AppearancePicker({
  entry,
  shiny,
}: {
  entry: PokemonEntry;
  shiny: boolean;
}) {
  const prefs = useContext(Preferences);
  const t = useTranslations("pokemonDemo");
  const options = forms[entry.id];
  if (!prefs || !options) return null;
  return (
    <div
      role="group"
      aria-label={t("illustration")}
      className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-card p-1 text-card-foreground shadow-lg"
    >
      {["", ...options].map((slug, i) => (
        <button
          type="button"
          className="size-12 shrink-0 rounded-lg hover:bg-muted focus-visible:ring-inset focus-visible:ring-2 aria-pressed:bg-muted aria-pressed:ring-inset aria-pressed:ring-2 aria-pressed:ring-primary"
          key={slug}
          aria-label={entry.name + " · " + t("variant") + " " + (i + 1)}
          aria-pressed={(prefs.picks[entry.id] ?? "") === slug}
          onClick={() => prefs.choose(entry.id, slug)}
        >
          <Image
            unoptimized
            draggable={false}
            width={48}
            height={48}
            alt=""
            className="[image-rendering:pixelated]"
            src={
              slug
                ? spritePath(slug, shiny)
                : "/pokemon/" + (shiny ? entry.shiny : entry.sprite)
            }
          />
        </button>
      ))}
    </div>
  );
}
