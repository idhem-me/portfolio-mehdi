import {
  collectionEntries,
  forms,
  validAlbumKey,
} from "../src/features/pokemon/forms";
import catalogue from "../src/features/pokemon/catalogue.json";
import { readFileSync } from "node:fs";

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  describe as describeCard,
  draw,
  drawPacks,
  specialRank,
  purchase,
  sellDuplicates,
  balance,
} from "../src/app/[locale]/pokemon/album";

test("slot boundaries and reveal order", (t) => {
  for (let i = 0; i < 6; i++) {
    const legend = i === 5 ? 0.05 : 0.01;
    const end = i === 5 ? 0.06 : 0.012;
    assert.equal(specialRank(i, legend - 0.000001), 4);
    assert.equal(specialRank(i, legend), 5);
    assert.equal(specialRank(i, end - 0.000001), 5);
    assert.equal(specialRank(i, end), 0);
  }
  const rolls = [
    0.5, 0.005, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.055, 0.5,
  ];
  t.mock.method(Math, "random", () => rolls.shift() ?? 0.5);
  assert.deepEqual(
    draw(
      specialEntries(base, 3, (key) => key),
      1,
      { since: 1, spent: 0, counts: {} },
    ).cards.map((c) => (c.rank >= 4 ? c.rank : 0)),
    [4, 0, 0, 0, 0, 5],
  );
});

test("Ultra Beasts use legendary rank without reclassifying mythical neighbours", () => {
  for (const id of [
    793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806, 801, 802, 807,
  ]) {
    const { rank } = describeCard({
      id,
      generation: 7,
      name: "",
      types: [],
      sprite: null,
      shiny: null,
    });
    assert.equal(rank, [801, 802, 807].includes(id) ? 5 : 4);
  }
});

const base = catalogue.map((row) => ({ ...row, name: row.slug }));
test("disabled forms and incomplete sprite pairs leave the base collection unchanged", () => {
  assert.equal(
    collectionEntries(
      base,
      false,
      () => assert.fail(),
      () => assert.fail(),
    ),
    base,
  );
  assert.deepEqual(
    collectionEntries(
      base,
      true,
      (path) => path.includes("/normal/"),
      () => assert.fail(),
    ),
    base,
  );
  for (const key of [
    "0",
    "-0",
    "01",
    "1026",
    "99999",
    "-1026",
    "1e2",
    "-10000",
  ])
    assert.equal(validAlbumKey(key), false);
  for (const key of ["1", "-1025", "10001", "-10001"])
    assert.equal(validAlbumKey(key), true);
});

test("forms have unique album keys, regional types and localized labels", () => {
  assert.equal(forms.length, 115);
  for (const locale of ["ar", "de", "en", "es", "fr", "it", "zh"]) {
    const labels = JSON.parse(
      readFileSync("messages/" + locale + ".json", "utf8"),
    ).pokemonDemo;
    const entries = collectionEntries(
      base,
      true,
      () => true,
      (key) => {
        const [group, id] = key.split(".");
        assert.ok(labels[group][id], locale + " " + key);
        return labels[group][id];
      },
    );
    assert.equal(new Set(entries.map((e) => e.id)).size, 1140);
    for (const [id, n] of [
      [666, 20],
      [201, 28],
      [351, 4],
      [386, 4],
      [479, 6],
      [128, 4],
    ]) {
      const variants = entries.filter((e) => (e.dexId ?? e.id) === id);
      assert.equal(new Set(variants.map((e) => e.name)).size, n);
    }
    const bird = entries.find((e) => e.dexId === 144)!;
    assert.equal(describeCard(bird).rank, 4);
    assert.equal(bird.generation, 8);
    assert.deepEqual(bird.types, [14, 3]);
  }
});

test("patterns share one species slot and keep separate shiny counts", (t) => {
  const entries = collectionEntries(
    base,
    true,
    () => true,
    (key) => key,
  );
  const sample = entries.filter((e) =>
    [650, 651, 652, 653, 654, 666].includes(e.dexId ?? e.id),
  );
  t.mock.method(Math, "random", () => 0.06);
  const result = draw(
    sample,
    6,
    { since: 1, spent: 0, counts: { "666": 2 } },
    true,
  );
  assert.equal(result.album.counts["666"], 2);
  assert.equal(result.album.counts["-10086"], 1);
  assert.equal(result.cards.length, 6);
});

test("God Pack gift is free and ten natural God Packs debit ten boosters", (t) => {
  const album = { since: 1, spent: 0, counts: {} };
  const active = specialEntries(base, 3, (key) => key);
  const random = t.mock.method(Math, "random", () => 0.8);
  for (const generation of [1, 2, 3]) {
    random.mock.mockImplementation(() => 0.8);
    const gift = draw(active, generation, album, "god");
    assert.equal(gift.album.spent, 0);
    random.mock.mockImplementation(() => 0.0005);
    const batch = drawPacks(active, generation, album, 10);
    assert.equal(batch.album.spent, 10);
    assert.equal(batch.cards.length, 60);
    for (const hand of [
      gift.cards,
      ...Array.from({ length: 10 }, (_, i) =>
        batch.cards.slice(i * 6, i * 6 + 6),
      ),
    ]) {
      assert.equal(
        new Set(hand.map((c) => c.entry.id + ":" + c.shiny)).size,
        6,
      );
      assert.equal(hand.filter((c) => c.rank === 4).length, 4);
      assert.equal(hand.filter((c) => c.rank === 5).length, 2);
      assert.ok(hand.some((c) => c.shiny));
    }
  }
});

test("store uses one balance and refuses unaffordable purchases", () => {
  const original = { since: 1, spent: 3, counts: { "252": 1 } };
  assert.equal(balance(original), 500);
  const paid = purchase(base, 1, original, "bonus")!.album;
  assert.deepEqual(paid, { ...original, coins: 0, bonus: 5 });
  for (const [kind, count] of [
    ["single", 1],
    ["bonus", 5],
    ["bonus10", 10],
    ["bonus100", 100],
  ] as const) {
    const richer = {
      ...original,
      bonus: 3,
      coins: count === 1 ? 150 : count * 100,
    };
    assert.deepEqual(purchase(base, 1, richer, kind)?.album, {
      ...richer,
      bonus: 3 + count,
      coins: 0,
    });
    assert.equal(
      purchase(base, 1, { ...richer, coins: richer.coins - 1 }, kind),
      null,
    );
  }
  for (const kind of ["god", "gift", "bonus"] as const)
    assert.equal(purchase(base, 1, paid, kind), null);
  const refilled = purchase(base, 1, paid, "refill", 86399998)!.album;
  assert.equal(balance(refilled), 250);
  assert.equal(purchase(base, 1, refilled, "refill", 86399999), null);
  assert.equal(
    purchase(base, 1, refilled, "refill", 86400000)?.album.coins,
    500,
  );
  const shiny = purchase(base, 1, original, "gift")!;
  assert.equal(balance(shiny.album), 250);
  assert.equal(shiny.album.spent, 3);
  assert.equal(shiny.album.counts["252"], 1);
  assert.equal(shiny.cards.length, 6);
});

import { specialEntries, specials } from "../src/features/pokemon/appearances";
import { inRotation } from "../src/app/[locale]/pokemon/rotation";
test("secret cards are independent and regional forms follow their own release", () => {
  const active = specialEntries(base, 3, (k) => k);
  assert.equal(active.length, 473);
  assert.equal(new Set(active.map((e) => e.id)).size, 473);
  const all = specialEntries(base, 9, (k) => k);
  for (const form of specials.values()) {
    const e = all.find((x) => x.id === form.id)!;
    assert.equal(describeCard(e).rank, form.rank);
    assert.equal(inRotation(-e.id), e.generation <= 3);
    assert.equal(validAlbumKey(String(-e.id)), true);
    assert.ok(
      readFileSync("public/pokemon/" + e.sprite).length &&
        readFileSync("public/pokemon/" + e.shiny).length,
    );
    for (const [suffix, gen] of Object.entries({
      alola: 7,
      galar: 8,
      hisui: 8,
      paldea: 9,
    })) {
      if (form.slug.includes(suffix)) {
        assert.equal(e.generation, gen);
        assert.ok(
          !specialEntries(base, gen - 1, (k) => k).some((x) => x.id === e.id),
        );
      }
    }
  }
  assert.ok(!active.some((e) => e.sprite?.includes("sandslash-alola")));
});
test("a Mega pull does not unlock the original card", (t) => {
  const cards = specialEntries(base, 3, (k) => k);
  const rolls = [0.6, 0.011, 0.07];
  t.mock.method(Math, "random", () => rolls.shift() ?? 0.6);
  const pack = draw(cards, 1, { counts: {}, since: 1, spent: 0 });
  assert.equal(pack.cards[0].entry.id, 30034);
  assert.equal(pack.cards[0].rank, 5);
  assert.equal(pack.album.counts["6"], undefined);
});

import { packOdds } from "../src/app/[locale]/pokemon/odds";
test("odds account for six unique cards, natural God Packs and the Johto cap", () => {
  const active = specialEntries(base, 3, (k) => k);
  const odds = packOdds(active);
  assert.equal(odds.size, 473);
  for (const gen of [1, 2, 3]) {
    const region = active.filter((e) => e.generation === gen);
    for (const key of ["pack", "god"] as const) {
      const total = region.reduce((sum, e) => sum + odds.get(e.id)![key], 0);
      assert.ok(Math.abs(total - 6) < 1e-10);
    }
  }
  assert.equal(odds.get(6)?.god, 0);
  assert.equal(odds.get(30034)?.god, 2 / 34);
  assert.equal(odds.get(243)?.god, 0.8);
  assert.ok(
    Math.abs(odds.get(30034)!.pack - (0.999 * 0.02 + 0.002) / 34) < 1e-12,
  );
  assert.ok(
    Math.abs(
      odds.get(243)!.pack - ((0.999 * (0.1 - 0.01 ** 5 * 0.05)) / 5 + 0.0008),
    ) < 1e-14,
  );
});

import { openingEffect } from "../src/app/[locale]/pokemon/opening-effect";
test("opening effects prioritize packs and only reveal visible cards", () => {
  const common = { rank: 1, entry: {} },
    legend = { rank: 4, entry: {} },
    ultra = { rank: 5, entry: {} },
    secret = { rank: 4, entry: { dexId: 6 } };
  const pack = [common, legend, ultra, secret];
  assert.equal(openingEffect(pack, common), undefined);
  assert.equal(openingEffect(pack, legend), "heatwave");
  assert.equal(openingEffect(pack, ultra), "grainient");
  assert.equal(openingEffect(pack), "spiral");
  assert.equal(
    openingEffect([legend, legend, legend, secret, ultra, ultra], secret),
    "aurora",
  );
});

test("Hoenn secrets and future Paradox rarity", () => {
  const hoenn = specialEntries(base, 3, (k) => k).filter(
    (c) => c.generation === 3,
  );
  assert.equal(hoenn.length, 165);
  for (const e of hoenn.filter((c) => c.dexId)) {
    assert.equal(describeCard(e).rank, [351, 386].includes(e.dexId!) ? 4 : 5);
  }
  for (const id of [
    984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995, 1005, 1006,
    1007, 1008, 1009, 1010, 1020, 1021, 1022, 1023,
  ]) {
    assert.equal(describeCard(base.find((e) => e.id === id)!).rank, 4);
    assert.equal(inRotation(id), false);
  }
});

test("instant resale pays per copy and preserves every signed variant atomically", () => {
  const entries = specialEntries(base, 3, (k) => k);
  const secret = entries.find((e) => e.dexId)!;
  const ids = [1, 2, 20, 3, 150, 151, secret.id, -1, -secret.id];
  const prices = [10, 25, 50, 75, 250, 500, 750, 1000, 1000];
  const counts = Object.fromEntries(ids.map((id) => [id, 3]));
  const original = { counts, since: 1, spent: 3, coins: 7, claimedDay: 1 };
  ids.forEach((id, i) =>
    assert.equal(
      sellDuplicates(entries, original, { [id]: 1 })?.coins,
      7 + prices[i],
    ),
  );
  const result = sellDuplicates(entries, original, { "1": 2, "-1": 1 });
  assert.deepEqual(result, {
    ...original,
    counts: { ...counts, "1": 1, "-1": 2 },
    coins: 1027,
  });
  for (const selection of [
    {},
    { "1": 3 },
    { "1": 0 },
    { "1": -2 },
    { "1": 1.5 },
    { "1": 1, "-1": 4 },
    { "4": 1 },
    { "387": 1 },
    { "01": 1 },
  ])
    assert.equal(
      sellDuplicates(entries, original, selection as Record<string, number>),
      null,
    );
  assert.equal(original.counts["1"], 3);
});

test("Deoxys uses one slot with 7:1:1:1 odds for packs and God Packs", (t) => {
  const active = specialEntries(base, 3, (k) => k);
  const odds = packOdds(active);
  const variants = active.filter((e) => e.dexId === 386);
  assert.equal(variants.length, 3);
  for (const key of ["pack", "god"] as const) {
    const standard = odds.get(385)![key];
    assert.ok(Math.abs(odds.get(386)![key] - standard * 0.7) < 1e-12);
    for (const form of variants)
      assert.ok(Math.abs(odds.get(form.id)![key] - standard * 0.1) < 1e-12);
  }
  const sample = active.filter(
    (e) => [377, 378, 379, 380, 385, 386].includes(e.id) || e.dexId === 386,
  );
  const random = t.mock.method(Math, "random", () => 0);
  for (let i = 0; i < 10; i++) {
    random.mock.mockImplementation(() => (i + 0.5) / 10);
    const { cards } = draw(
      sample,
      3,
      { since: 1, spent: 0, counts: {} },
      "god",
    );
    const picked = cards.filter((c) => (c.entry.dexId ?? c.entry.id) === 386);
    assert.equal(picked.length, 1);
    assert.equal(picked[0].entry.id, i < 7 ? 386 : variants[i - 7].id);
  }
});
