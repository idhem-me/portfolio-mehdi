import type { PokemonEntry } from "@/features/pokemon/data";
import {
  godLegends,
  godUltras,
  godChance,
  packSize,
  pools,
  slotRates,
} from "./album";

// A rank can run out before the last slot. Its remaining draws then go to
// the ordinary pool. Within a pool, every card has equal inclusion probability.
function expectedCount(limit: number, kind: "legend" | "ultra") {
  let counts = [1];
  for (let slot = 0; slot < packSize; slot++) {
    const p = slotRates(slot)[kind];
    const next = Array(counts.length + 1).fill(0);
    counts.forEach((mass, n) => {
      next[n] += mass * (1 - p);
      next[Math.min(n + 1, limit)] += mass * p;
    });
    counts = next;
  }
  return counts.reduce((total, mass, n) => total + mass * n, 0);
}

export function packOdds(entries: PokemonEntry[]) {
  const odds = new Map<number, { pack: number; god: number }>();
  const generations = new Set(entries.map((e) => e.generation));
  for (const generation of generations) {
    const ids = entries
      .filter((e) => e.generation === generation)
      .map((e) => e.id);
    const { regular, rare, ultra } = pools(ids);
    const legends = expectedCount(rare.length, "legend");
    const ultras = expectedCount(ultra.length, "ultra");
    const natural =
      rare.length >= godLegends && ultra.length >= godUltras ? godChance : 0;
    function assign(group: number[], expected: number, guaranteed: number) {
      for (const id of group) {
        const god = Math.min(1, guaranteed / group.length);
        odds.set(id, {
          pack: ((1 - natural) * expected) / group.length + natural * god,
          god,
        });
      }
    }
    assign(rare, legends, godLegends);
    assign(ultra, ultras, godUltras);
    assign(regular, packSize - legends - ultras, 0);
  }
  return odds;
}
