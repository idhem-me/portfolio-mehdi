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
} from "../src/app/[locale]/pokemon/album";

test("exclusive legendary, ultra and God Pack thresholds", (t) => {
  const random = t.mock.method(Math, "random", () => 0.5);
  for (const [generation, first, last] of [
    [1, 1, 151],
    [2, 152, 251],
  ]) {
    const entries = Array.from({ length: last - first + 1 }, (_, i) => ({
      id: first + i,
      generation,
      name: "",
      types: [],
      sprite: null,
      shiny: null,
    }));
    for (const roll of [
      0, 0.049999, 0.05, 0.059999, 0.06, 0.060999, 0.061, 0.99,
    ]) {
      random.mock.mockImplementationOnce(() => roll);
      const { cards } = draw(entries, generation, {
        since: 1,
        spent: 0,
        counts: {},
      });
      const god = roll >= 0.06 && roll < 0.061;
      assert.equal(
        cards.filter((c) => c.rank === 5).length,
        roll >= 0.05 && roll < 0.061 ? 1 : 0,
      );
      if (god) assert.ok(cards.some((c) => c.shiny));
      assert.equal(
        cards.filter((card) => card.rank === 4).length,
        god ? 4 : roll < 0.05 ? 1 : 0,
      );
      assert.equal(new Set(cards.map((card) => card.entry.id)).size, 5);
    }
  }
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
    [650, 651, 652, 653, 666].includes(e.dexId ?? e.id),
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
  assert.equal(result.cards.length, 5);
});

test("God Pack gift is free and ten natural God Packs debit ten boosters", (t) => {
  const album = { since: 1, spent: 0, counts: {} };
  const random = t.mock.method(Math, "random", () => 0.8);
  for (const generation of [1, 2]) {
    random.mock.mockImplementation(() => 0.8);
    const gift = draw(base, generation, album, "god");
    assert.equal(gift.album.spent, 0);
    random.mock.mockImplementation(() => 0.0605);
    const batch = drawPacks(base, generation, album, 10);
    assert.equal(batch.album.spent, 10);
    assert.equal(batch.cards.length, 50);
    for (const hand of [
      gift.cards,
      ...Array.from({ length: 10 }, (_, i) =>
        batch.cards.slice(i * 5, i * 5 + 5),
      ),
    ]) {
      assert.equal(new Set(hand.map((c) => c.entry.id)).size, 5);
      assert.equal(hand.filter((c) => c.rank === 4).length, 4);
      assert.equal(hand.filter((c) => c.rank === 5).length, 1);
      assert.ok(hand.some((c) => c.shiny));
    }
  }
});
