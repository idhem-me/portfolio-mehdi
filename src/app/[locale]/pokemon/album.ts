import { specials } from "@/features/pokemon/appearances";
import { inRotation } from "./rotation";
import type { PokemonEntry } from "@/features/pokemon/data";
import type { Card } from "../(site)/playground/pokemon-collection/prototype";

// Only evolutions obtainable within the first nine generations.
const lines: number[][] = [
  ...[
    1, 4, 7, 10, 13, 16, 29, 32, 43, 60, 63, 66, 69, 74, 92, 147, 152, 155, 158,
    179, 187, 246, 252, 255, 258, 265, 270, 273, 280, 287, 293, 304, 328, 363,
    371, 374, 387, 390, 393, 396, 403, 443, 495, 498, 501, 506, 519, 524, 532,
    535, 540, 543, 551, 574, 577, 582, 599, 602, 607, 610, 633, 650, 653, 656,
    661, 664, 669, 679, 704, 722, 725, 728, 731, 736, 761, 782, 789, 810, 813,
    816, 821, 824, 837, 856, 859, 885, 906, 909, 912, 921, 928, 932, 957, 996,
  ].map((i) => [i, i + 1, i + 2]),
  ...[
    19, 21, 23, 27, 37, 46, 48, 50, 52, 54, 58, 72, 77, 79, 84, 86, 88, 90, 96,
    98, 100, 102, 104, 109, 118, 120, 129, 138, 140, 161, 163, 165, 167, 170,
    177, 191, 194, 204, 209, 218, 223, 228, 231, 261, 276, 278, 283, 285, 290,
    296, 300, 307, 309, 316, 318, 320, 322, 325, 331, 333, 339, 341, 343, 345,
    347, 349, 353, 361, 366, 399, 401, 408, 410, 412, 415, 418, 420, 422, 425,
    427, 431, 434, 436, 447, 449, 451, 453, 456, 459, 504, 509, 511, 513, 515,
    517, 522, 527, 529, 546, 548, 554, 557, 559, 562, 564, 566, 568, 570, 572,
    580, 585, 588, 590, 592, 595, 597, 605, 613, 616, 619, 622, 627, 629, 636,
    659, 667, 672, 674, 677, 682, 684, 686, 688, 690, 692, 694, 696, 698, 708,
    710, 712, 714, 734, 739, 742, 744, 747, 749, 751, 753, 755, 757, 759, 767,
    769, 772, 803, 808, 819, 827, 829, 831, 833, 835, 840, 843, 846, 848, 850,
    852, 854, 868, 872, 878, 891, 915, 917, 919, 924, 926, 935, 938, 940, 942,
    944, 946, 948, 951, 953, 955, 960, 963, 965, 969, 971, 974, 999, 1012,
  ].map((i) => [i, i + 1]),
  [172, 25, 26],
  [173, 35, 36],
  [174, 39, 40],
  [41, 42, 169],
  [43, 44, 182],
  [60, 61, 186],
  [79, 199],
  [95, 208],
  [440, 113, 242],
  [116, 117, 230],
  [123, 212],
  [137, 233, 474],
  [238, 124],
  [239, 125, 466],
  [240, 126, 467],
  [298, 183, 184],
  [360, 202],
  [265, 268, 269],
  [290, 292],
  [366, 368],
  [406, 315, 407],
  [412, 414],
  [190, 424],
  [200, 429],
  [198, 430],
  [433, 358],
  [438, 185],
  [439, 122, 866],
  [446, 143],
  [458, 226],
  [215, 461],
  [81, 82, 462],
  [108, 463],
  [111, 112, 464],
  [114, 465],
  [175, 176, 468],
  [193, 469],
  [207, 472],
  [220, 221, 473],
  [280, 281, 475],
  [299, 476],
  [355, 356, 477],
  [361, 478],
  [789, 790, 792],
  [840, 842],
  [263, 264, 862],
  [52, 863],
  [222, 864],
  [83, 865],
  [562, 867],
  [234, 899],
  [123, 900],
  [216, 217, 901],
  [550, 902],
  [215, 903],
  [211, 904],
  [935, 937],
  [56, 57, 979],
  [194, 980],
  [203, 981],
  [206, 982],
  [624, 625, 983],
  [840, 1011, 1019],
  [884, 1018],
  ...[134, 135, 136, 196, 197, 470, 471, 700].map((i) => [133, i]),
  ...[106, 107, 237].map((i) => [236, i]),
];
const legends = new Set([
  // Paradox Pokémon, including the two cover legends already listed below.
  984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995, 1005, 1006, 1009,
  1010, 1020, 1021, 1022, 1023,
  // Ultra Beasts share the legendary roll, including previously owned cards.
  793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806, 144, 145, 146, 150,
  243, 244, 245, 249, 250, 377, 378, 379, 380, 381, 382, 383, 384, 480, 481,
  482, 483, 484, 485, 486, 487, 488, 638, 639, 640, 641, 642, 643, 644, 645,
  646, 716, 717, 718, 772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 800,
  888, 889, 890, 891, 892, 894, 895, 896, 897, 898, 905, 1001, 1002, 1003, 1004,
  1007, 1008, 1014, 1015, 1016, 1017, 1024,
]);
const mythical = new Set([
  151, 251, 385, 386, 489, 490, 491, 492, 493, 494, 647, 648, 649, 719, 720,
  721, 801, 802, 807, 808, 809, 893, 1025,
]);
export function describe(entry: PokemonEntry) {
  const id = entry.dexId ?? entry.id;
  const paths = lines.filter((line) => line.includes(id));
  const family = [...new Set(paths.flat())].filter(inRotation);
  const depth = paths[0]?.indexOf(id);
  const rank =
    specials.get(entry.id)?.rank ??
    (mythical.has(id)
      ? 5
      : legends.has(id)
        ? 4
        : depth === 0
          ? 0
          : depth === 2
            ? 3
            : depth === 1 && paths[0].length === 3
              ? 1
              : 2);
  return {
    entry,
    rank,
    family: entry.dexId ? [entry.id] : family.length ? family : [id],
  };
}
export const interval = 300000;
export type Album = {
  since: number;
  spent: number;
  bonus?: number;
  coins?: number;
  claimedDay?: number;
  counts: Record<string, number>;
};
export const keyFor = (id: number, shiny: boolean) => String(shiny ? -id : id);
export function stock(album: Album, now: number) {
  return Math.max(
    0,
    20 +
      (album.bonus ?? 0) +
      Math.floor(Math.max(0, now - album.since) / interval) -
      album.spent,
  );
}
export const packSize = 6;
export function slotRates(slot: number) {
  const legend = slot === packSize - 1 ? 50 : 10;
  const ultra = slot === packSize - 1 ? 10 : 2;
  return {
    legend: legend / 1000,
    ultra: ultra / 1000,
    combined: (legend + ultra) / 1000,
  };
}
export function specialRank(slot: number, roll: number) {
  const { legend, combined } = slotRates(slot);
  return roll < legend ? 4 : roll < combined ? 5 : 0;
}
export const godUltras = 2;
export const godLegends = packSize - godUltras;
export const godChance = 0.001;
export const shinyDenominator = 4096;
export function pools(ids: number[]) {
  const rare: number[] = [],
    ultra: number[] = [],
    regular: number[] = [];
  for (const id of ids) {
    const rank = specials.get(id)?.rank;
    (rank === 5 || mythical.has(id)
      ? ultra
      : rank === 4 || legends.has(id)
        ? rare
        : regular
    ).push(id);
  }
  return { rare, ultra, regular };
}
// Group before drawing without replacement. Deoxys has one ultra-rare slot,
// with seven shares for its base card and one for each secret form.
export function drawGroups(entries: PokemonEntry[], generation: number) {
  const groups = new Map<
    number,
    { total: number; options: { entry: PokemonEntry; weight: number }[] }
  >();
  for (const entry of entries) {
    if (entry.generation !== generation) continue;
    const id =
      entry.dexId === 386
        ? 386
        : specials.has(entry.id)
          ? entry.id
          : (entry.dexId ?? entry.id);
    const group = groups.get(id) ?? { total: 0, options: [] };
    const weight = entry.id === 386 ? 7 : 1;
    group.options.push({ entry, weight });
    group.total += weight;
    groups.set(id, group);
  }
  return groups;
}
export function draw(
  entries: PokemonEntry[],
  generation: number,
  album: Album,
  gift: boolean | "god" = false,
) {
  const groups = drawGroups(entries, generation);
  const { rare, ultra, regular } = pools([...groups.keys()]);
  const god =
    gift === "god" ||
    (rare.length >= godLegends &&
      ultra.length >= godUltras &&
      Math.random() < godChance);
  const shinySlot = god ? Math.floor(Math.random() * packSize) : packSize - 1;
  const counts = { ...album.counts };
  const cards: Card[] = [];
  for (let i = 0; i < packSize; i++) {
    const rank = god ? (i < godLegends ? 4 : 5) : specialRank(i, Math.random());
    const pool =
      rank === 5 && ultra.length
        ? ultra
        : rank === 4 && rare.length
          ? rare
          : regular;
    const id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const { options, total } = groups.get(id)!;
    let roll = options.length === 1 ? 0 : Math.floor(Math.random() * total);
    const { entry } = options.find((option) => (roll -= option.weight) < 0)!;
    const shiny =
      ((god || gift) && i === shinySlot) ||
      crypto.getRandomValues(new Uint16Array(1))[0] % shinyDenominator === 0;
    const key = keyFor(entry.id, shiny);
    counts[key] = (counts[key] ?? 0) + 1;
    cards.push({ ...describe(entry), shiny, fresh: counts[key] === 1 });
  }
  return {
    cards,
    album: { ...album, spent: album.spent + (gift ? 0 : 1), counts },
  };
}

// Each pack has its own pool. Carry ownership forward so a new variant
// is marked only on its first appearance in the whole run.
export function drawPacks(
  entries: PokemonEntry[],
  generation: number,
  album: Album,
  quantity: 1 | 10,
) {
  const cards: Card[] = [];
  let next = album;
  for (let i = 0; i < quantity; i++) {
    const pack = draw(entries, generation, next);
    next = pack.album;
    cards.push(...pack.cards);
  }
  return { cards, album: next };
}

// Existing albums receive the same starting balance as new ones.
export const balance = (album: Album) => album.coins ?? 500;
export const bundles = ["single", "bonus", "bonus10", "bonus100"] as const;
export const packCounts = {
  single: 1,
  bonus: 5,
  bonus10: 10,
  bonus100: 100,
} as const;
export const prices = {
  single: 150,
  bonus: 500,
  bonus10: 1000,
  bonus100: 10000,
  gift: 250,
  god: 1000,
} as const;
export const refillCoins = 250;
export const utcDay = (now: number) => Math.floor(now / 86_400_000);
export const canClaim = (album: Album, now: number) =>
  (album.claimedDay ?? -1) < utcDay(now);
export type StoreAction = keyof typeof prices | "refill";

export function purchase(
  entries: PokemonEntry[],
  generation: number,
  album: Album,
  kind: StoreAction,
  now = Date.now(),
) {
  if (kind === "refill" && !canClaim(album, now)) return null;
  const coins =
    balance(album) + (kind === "refill" ? refillCoins : -prices[kind]);
  if (!Number.isSafeInteger(coins) || coins < 0) return null;
  const paid = { ...album, coins };
  if (kind === "refill")
    return { album: { ...paid, claimedDay: utcDay(now) }, cards: [] };
  if (kind !== "gift" && kind !== "god") {
    const bonus = (album.bonus ?? 0) + packCounts[kind];
    if (!Number.isSafeInteger(bonus)) return null;
    return { album: { ...paid, bonus }, cards: [] };
  }
  return draw(entries, generation, paid, kind === "god" ? "god" : true);
}

const resale = [10, 25, 50, 75, 250, 500] as const;
export function resalePrice({
  entry,
  shiny,
  rank,
}: Pick<Card, "entry" | "shiny" | "rank">) {
  return shiny ? 1000 : entry.dexId ? 750 : resale[rank];
}

// Signed album keys separate normal and shiny copies of each form.
export function sellDuplicates(
  entries: PokemonEntry[],
  album: Album,
  selection: Record<string, number>,
) {
  const available = new Map(entries.map((entry) => [entry.id, entry]));
  const counts = { ...album.counts };
  let coins = balance(album);
  if (!Object.keys(selection).length) return null;
  for (const [key, quantity] of Object.entries(selection)) {
    const id = Number(key);
    const entry = available.get(Math.abs(id));
    const owned = counts[key];
    if (
      !entry ||
      !inRotation(id) ||
      String(id) !== key ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      !Number.isSafeInteger(owned) ||
      owned <= quantity
    )
      return null;
    coins += quantity * resalePrice({ ...describe(entry), shiny: id < 0 });
    counts[key] = owned - quantity;
  }
  if (!Number.isSafeInteger(coins)) return null;
  return { ...album, counts, coins };
}
