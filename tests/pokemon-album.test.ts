import { test } from "node:test";
import assert from "node:assert/strict";
import {
  describe as describeCard,
  draw,
} from "../src/app/[locale]/pokemon/album";

test("one legendary roll per pack with a strict 5% threshold", (t) => {
  const random = t.mock.method(Math, "random", () => 0.5);
  for (const [generation, first, last] of [
    [1, 1, 151],
    [7, 722, 809],
  ]) {
    const entries = Array.from({ length: last - first + 1 }, (_, i) => ({
      id: first + i,
      generation,
      name: "",
      types: [],
      sprite: null,
      shiny: null,
    }));
    for (const roll of [0, 0.049999, 0.05, 0.99]) {
      random.mock.mockImplementationOnce(() => roll);
      const { cards } = draw(entries, generation, {
        since: 1,
        spent: 0,
        counts: {},
      });
      assert.equal(
        cards.filter((card) => card.rank === 4).length,
        roll < 0.05 ? 1 : 0,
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
