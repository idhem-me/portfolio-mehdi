import { specials } from "./appearances";
import rows from "./forms.json";
import type { PokemonEntry } from "./data";

// Stable PokéAPI pokemon_form IDs are distinct from the national dex number.
type FormRow = [number, number, number, string, number[]];
export const forms = (rows as FormRow[]).map(
  ([id, dexId, generation, slug, types]) => ({
    id,
    dexId,
    generation,
    slug,
    types,
    sprite: "forms/normal/" + slug + ".png",
    shiny: "forms/shiny/" + slug + ".png",
  }),
);
const known = new Set(forms.map((form) => form.id));

// Preserve previously earned forms if the feature is later switched off.
export function validAlbumKey(key: string) {
  if (!/^-?[1-9]\d{0,4}$/.test(key)) return false;
  const id = Math.abs(Number(key));
  return id <= 1025 || known.has(id) || specials.has(id);
}

export function collectionEntries(
  base: PokemonEntry[],
  enabled: boolean,
  available: (path: string) => boolean,
  label: (key: string) => string,
): PokemonEntry[] {
  if (!enabled) return base;
  const active = forms.filter((f) => available(f.sprite) && available(f.shiny));
  const species = new Map(base.map((e) => [e.id, e]));
  const variants = new Set(active.map((f) => f.dexId));
  function named(entry: PokemonEntry, suffix: string) {
    return { ...entry, name: entry.name + " · " + suffix };
  }
  const originals = base.map((e) => {
    if (!variants.has(e.id)) return e;
    if (e.id === 201) return named(e, "A");
    if (e.id === 666 || e.id === 386) return named(e, label("forms.f" + e.id));
    return e;
  });
  const extras = active.map(({ slug, ...form }) => {
    const original = species.get(form.dexId)!;
    let suffix: string;
    if (form.dexId === 201) {
      const letter = slug.slice("unown-".length);
      suffix =
        letter === "question"
          ? "?"
          : letter === "exclamation"
            ? "!"
            : letter.toUpperCase();
    } else if (slug.includes("-hisui")) suffix = label("forms.hisui");
    else if (slug.includes("-alola")) suffix = label("regions.Alola");
    else if (slug.includes("-galar"))
      suffix =
        label("regions.Galar") +
        (slug.endsWith("-zen") ? " · " + label("forms.f10337") : "");
    else if (slug.includes("-paldea"))
      suffix =
        label("regions.Paldea") +
        (form.dexId === 128 ? " · " + label("forms.f" + form.id) : "");
    else suffix = label("forms.f" + form.id);
    return named({ ...original, ...form }, suffix);
  });
  return [...originals, ...extras];
}
