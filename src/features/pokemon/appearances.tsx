import rows from "./appearances.json";
import type { PokemonEntry } from "./data";

// Separate namespace from legacy pokemon_form keys and national IDs.
export const specials = new Map(rows.map((row) => [row.id, row]));

export function specialEntries(
  base: PokemonEntry[],
  limit: number,
  label: (key: string) => string,
): PokemonEntry[] {
  const result: PokemonEntry[] = [];
  for (const entry of base) {
    if (entry.generation > limit) continue;
    result.push(entry);
    for (const row of rows) {
      if (row.dexId !== entry.id || row.generation > limit) continue;
      result.push({
        ...entry,
        id: row.id,
        dexId: entry.id,
        generation: row.generation,
        name: entry.name + " · " + label("special." + row.label),
        types: row.types ?? entry.types,
        sprite: "appearances/normal/" + row.slug + ".png",
        shiny: "appearances/shiny/" + row.slug + ".png",
      });
    }
  }
  return result;
}
