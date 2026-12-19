import { test } from "node:test";
import assert from "node:assert/strict";
import { draw } from "../src/app/[locale]/pokemon/album";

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
