import specials from "../src/features/pokemon/appearances.json";
function regionOf(id: number) {
  const key = Math.abs(id);
  return (
    specials.find((e) => e.id === key)?.generation ??
    (key > 0 && key <= 151
      ? 1
      : key > 151 && key <= 251
        ? 2
        : key > 251 && key <= 386
          ? 3
          : 0)
  );
}
function spriteRegion(src: string) {
  const slug = src.split("/").pop()!.split(".")[0];
  return (
    specials.find((e) => e.slug === slug)?.generation ?? regionOf(Number(slug))
  );
}
import { test, expect, type Locator } from "@playwright/test";

async function checkPreview(tile: Locator) {
  const page = tile.page();
  await tile.click();
  const preview = page.locator("[data-front-preview]");
  await expect(preview.locator("[data-rank]")).toHaveCount(1);
  await expect(preview.locator("[data-rank]")).toHaveCSS(
    "border-top-style",
    "solid",
  );
  await expect(preview.locator("[data-rank]")).toHaveCSS(
    "border-top-width",
    "4px",
  );
  await expect(preview.locator("img")).toHaveAttribute(
    "src",
    (await tile.locator("img").getAttribute("src"))!,
  );
  const front = preview.locator("[data-inspect-front]");
  await front.click();
  await expect(front).toBeVisible();
  await expect(preview.locator("[aria-pressed]")).toHaveCount(0);
  const box = (await front.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.68, {
    steps: 5,
  });
  if (
    !(await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ))
  )
    await expect
      .poll(() =>
        front.evaluate((el) =>
          Math.abs(
            new DOMMatrix(getComputedStyle(el.parentElement!).transform).m13,
          ),
        ),
      )
      .toBeGreaterThan(0.01);
  await page.mouse.up();
  await expect(front).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(preview).toHaveCount(0);
}
async function checkRows(cards: Locator) {
  const { width, height } = cards.page().viewportSize()!;
  const rows = await cards.evaluateAll((nodes) => {
    const counts = new Map<number, number>();
    for (const card of nodes) {
      const y = Math.round(card.getBoundingClientRect().top);
      counts.set(y, (counts.get(y) ?? 0) + 1);
    }
    return [...counts.values()];
  });
  expect(rows).toEqual(width <= 512 && height >= width ? [2, 2, 2] : [3, 3]);
}

test("local album, pack and shop", async ({ page, isMobile }, testInfo) => {
  test.skip(!process.env.POKEMON_DEMO);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/pokemon");
  const stock = page.locator("[data-stock]");
  await expect(stock).toHaveText("20", { timeout: 30000 });
  const nav = page.locator("main nav button");
  await expect(nav).toHaveCount(4);
  await page.screenshot({ path: testInfo.outputPath("home.png") });
  const covers = page.locator("[data-collection]");
  await expect(covers).toHaveCount(3);
  expect(
    await page
      .locator("#opening")
      .evaluate(
        (el) => el.clientWidth === document.documentElement.clientWidth,
      ),
  ).toBe(true);
  const designs = await covers.evaluateAll((nodes) =>
    nodes.map((node) => {
      const print = node.querySelector("img")!.parentElement!;
      return [
        getComputedStyle(print).backgroundImage,
        getComputedStyle(print.parentElement!).backgroundImage,
      ];
    }),
  );
  for (const column of [0, 1]) {
    const styles = new Set(designs.map((row) => row[column]));
    expect(styles.has("none")).toBe(false);
    expect(styles.size).toBe(3);
  }
  await covers.first().press("ArrowLeft");
  await expect(page.locator("[data-progress]")).toHaveText("0/135");
  await covers.last().press("ArrowRight");
  await expect(page.locator("[data-progress]")).toHaveText("0/151");
  const johto = page.locator('[data-collection="02"]');
  await page.getByRole("button", { name: "Johto", exact: true }).click();
  await expect(johto).toHaveAttribute("aria-current", "true");
  async function checkPackLabels(container: Locator) {
    const sizes = await container
      .locator("[data-series]")
      .evaluate((el) =>
        Array.from(
          el.querySelectorAll("[data-seam] span, [data-wrapper] strong + span"),
          (label) =>
            parseFloat(getComputedStyle(label).fontSize) / el.clientWidth,
        ),
      );
    expect(sizes).toHaveLength(2);
    for (const size of sizes) expect(size).toBeCloseTo(0.05, 3);
  }
  await checkPackLabels(johto);
  const coverWidth = (await johto.boundingBox())!.width;
  await johto.click();
  await expect(stock).toHaveText("19");
  const picker = page.locator("[data-picker]");
  await expect(picker.locator('[data-series="02"]')).toHaveCount(10);
  await expect(page.locator("main nav")).toBeHidden();
  await expect(page.locator("main header")).toBeHidden();
  expect(
    await picker.evaluate((el) => el.clientHeight / innerHeight),
  ).toBeGreaterThan(0.82);
  await expect(picker).toBeVisible();
  await picker.evaluate((el) =>
    Promise.all(el.getAnimations().map((anim) => anim.finished)).then(
      () => undefined,
    ),
  );
  await page.screenshot({ path: testInfo.outputPath("picker.png") });
  await expect(
    page.getByRole("heading", { name: "Choisis ton booster" }),
  ).toBeVisible();
  const center = picker.locator('button[aria-current="true"]');
  await checkPackLabels(center);
  const packBox = (await center.boundingBox())!;
  expect(packBox.width).toBeGreaterThan(coverWidth);
  const x = packBox.x + packBox.width / 2,
    y = packBox.y + packBox.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - packBox.width * 0.8, y, { steps: 14 });
  await page.mouse.up();
  await expect(picker.locator("button").first()).toHaveAttribute(
    "aria-current",
    "false",
  );
  await expect(picker).toBeVisible();
  await picker.getByRole("region").press("Home");
  await expect(picker.locator("button").first()).toHaveAttribute(
    "aria-current",
    "true",
  );
  const initialWidth = (await center.boundingBox())!.width;
  await center.click();
  await expect(page.locator("[data-pack-front]")).toContainText("Johto");
  await expect(page.locator("[data-picker]")).toHaveCount(0);
  await expect(page.locator("[data-hold]")).toHaveCount(0);
  const seal = page.locator("[data-seal]");
  await expect
    .poll(() => seal.evaluate((el) => getComputedStyle(el, "::before").height))
    .toBe("3px");
  await checkPackLabels(page.locator("[data-stage]"));
  await seal.hover({ trial: true });
  const box = (await seal.boundingBox())!;
  expect(box.width).toBeGreaterThan(initialWidth);
  const mid = box.y + box.height / 2 + box.width * 0.34;
  expect(
    Math.abs(mid / (await page.evaluate(() => innerHeight)) - 0.6),
  ).toBeLessThan(0.03);
  await expect(seal).toHaveAttribute("data-hint", "true");
  if (isMobile)
    expect(box.y + box.height / 2).toBeGreaterThan(
      await page.evaluate(() => innerHeight * 0.41),
    );
  await page.mouse.move(box.x + box.width * 0.22, box.y + box.height / 2);
  await page.mouse.down();
  await expect(seal).not.toHaveAttribute("data-hint", "true");
  await page.mouse.move(box.x + box.width * 0.53, box.y + box.height / 2, {
    steps: 10,
  });
  await page.mouse.up();
  await expect(stock).toHaveText("19", { timeout: 10000 });
  await expect(page.locator("[data-pile]")).toBeVisible({ timeout: 90000 });
  let behind = await page.locator("[data-pile] img").nth(1).elementHandle();
  for (let i = 0; i < 6; i++) {
    await expect(page.locator("#opening [aria-live]")).toContainText(
      i + 1 + " / 6",
      { timeout: 15000 },
    );
    const images = page.locator("[data-pile] img");
    if (i > 0)
      expect(
        await images
          .first()
          .evaluate((el, previous) => el === previous, behind),
      ).toBe(true);
    if (i < 5) behind = await images.nth(1).elementHandle();
    await expect(page.locator("#opening button")).toHaveCount(0);
    await expect(page.locator("#opening [aria-live]")).toHaveClass(/sr-only/);
    await expect(page.locator("[data-card-steps] span")).toHaveCount(6);
    await expect(
      page.locator("[data-card-steps] [data-active=true]"),
    ).toHaveCount(i + 1);
    if (i === 0) await page.locator('#opening [role="button"]').press("Enter");
    else if (i === 1 || i === 4) {
      if (isMobile) await page.touchscreen.tap(8, 8);
      else await page.mouse.click(8, 8);
    } else await page.locator("[data-pile]").click();
  }
  await expect(page.locator("[data-hand-card]")).toHaveCount(6, {
    timeout: 15000,
  });
  await expect(page.locator("[data-recap-actions] button")).toHaveCount(1);
  const title = page.getByRole("heading", {
    name: "Récapitulatif · 1 booster",
    exact: true,
  });
  await expect(title).toBeVisible();
  expect((await title.boundingBox())!.y).toBeLessThan(48);
  await checkRows(page.locator("[data-hand-card]"));
  await checkPreview(page.locator("[data-hand-card]").first());
  const finishBox = (await page
    .locator("[data-recap-actions] > button")
    .boundingBox())!;
  expect(finishBox.width).toBeLessThanOrEqual(360);
  expect(
    Math.abs(
      finishBox.x + finishBox.width / 2 - page.viewportSize()!.width / 2,
    ),
  ).toBeLessThan(1);
  const bottomGap = await page
    .locator("[data-recap-actions]")
    .evaluate((el) => innerHeight - el.getBoundingClientRect().bottom);
  expect(bottomGap).toBeGreaterThanOrEqual(0);
  expect(bottomGap).toBeLessThanOrEqual(36);
  await page.getByText("Terminer", { exact: true }).click();
  await expect(page.locator("[data-ten]")).toBeVisible();
  await nav.nth(1).click();
  const images = page.locator("#collection img");
  await expect(images).toHaveCount(6);
  expect(
    (
      await images.evaluateAll((nodes) =>
        nodes.map((el) => el.getAttribute("src")!),
      )
    ).every((src) => spriteRegion(src) === 2),
  ).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("album.png") });
  await page.locator("#collection [aria-controls=album-filters]").click();
  await page.getByRole("searchbox").fill("9999");
  await expect(images).toHaveCount(0);
  await page
    .getByRole("button", { name: "Réinitialiser les filtres", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(images).toHaveCount(6);
  await nav.nth(2).click();
  await expect(page.locator("#trade h1")).toHaveText("Échange");
  await expect(page.locator("#trade img")).toHaveCount(0);
  await nav.nth(3).click();
  await expect(page.locator("#store")).toBeVisible();
  await expect(page.locator("#store button")).toHaveCount(7);
  await page.reload();
  await expect(stock).toHaveText("19", { timeout: 30000 });
  await nav.nth(1).click();
  await expect(images).toHaveCount(6);
  expect(errors).toEqual([]);
});

test("managed pack is drawn once before picking a wrapper", async ({
  page,
}) => {
  test.skip(!process.env.POKEMON_DEMO);
  const album = { since: Date.now(), spent: 0, counts: {} };
  const draws: unknown[] = [];
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.route("**/api/pokemon/account/album", (route) =>
    route.fulfill({
      json: {
        user: { id: "10000000-0000-4000-8000-000000000000" },
        managed: true,
        trades: false,
        album,
        revision: 1,
      },
    }),
  );
  await page.route("**/api/pokemon/account/profile", (route) =>
    route.fulfill({
      json: {
        profile: { name: "Alex", code: "0123456789AB", avatar: null },
        links: [],
        offers: [],
        album,
        revision: 1,
        ok: true,
      },
    }),
  );
  await page.route("**/api/pokemon/account/play", (route) => {
    draws.push(route.request().postDataJSON());
    const cards = [1, 2, 3, 4, 5, 6].map((id) => ({
      id,
      shiny: false,
      fresh: true,
    }));
    return route.fulfill({
      json: {
        revision: 2,
        album: {
          ...album,
          spent: 1,
          counts: Object.fromEntries(cards.map(({ id }) => [id, 1])),
        },
        cards,
      },
    });
  });
  await page.goto("/pokemon");
  await page.locator('[data-collection="01"]').click();
  await expect(page.locator("[data-stock]")).toHaveText("19");
  expect(draws).toEqual([
    expect.objectContaining({ kind: "pack", generation: 1, quantity: 1 }),
  ]);
  const wheel = page.locator("[data-picker]");
  await wheel.getByRole("region").press("ArrowRight");
  const second = wheel.locator("button").nth(1);
  await expect(second).toHaveAttribute("aria-current", "true");
  await second.press("Enter");
  await page.locator("[data-pack-front]").click({ timeout: 10000 });
  await expect(page.locator("[data-pile]")).toBeVisible();
  expect(draws).toHaveLength(1);
});

test("album refill, filters and seal", async ({ page }) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.route("**/api/pokemon/account/album", (route) =>
    route.fulfill({ json: { user: null, revision: 0 } }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    localStorage.setItem("analytics_consent", "denied");
    localStorage.setItem("pokemon-guest-singles-v1", "4");
    localStorage.setItem(
      "pokemon-collection-v1",
      JSON.stringify({
        since: Date.now() - 300000,
        spent: 20,
        counts: { "4": 2, "152": 1, "387": 1 },
      }),
    );
  });
  await page.goto("/pokemon");
  await expect(page.locator("[data-stock]")).toHaveText("1", {
    timeout: 30000,
  });
  await expect(page.locator("[data-ten]")).toBeDisabled();
  const tabs = page.locator("main nav button");
  await tabs.nth(2).click();
  await expect(page.locator("#trade img")).toHaveCount(1);
  await expect(page.locator("#trade button")).toContainText("×1");
  await tabs.nth(1).click();
  const filters = page.locator("#collection [data-choice]");
  const images = page.locator("#collection img");
  await expect(images).toHaveCount(2);
  await expect(page.locator("#collection")).toContainText("2 / 386");
  const list = page.getByRole("button", { name: "Liste", exact: true });
  await list.click();
  await expect(page.locator("#collection")).toContainText("×2");
  await page.reload();
  await tabs.nth(1).click();
  await expect(list).toHaveAttribute("aria-pressed", "true");
  await images.first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#collection [aria-controls=album-filters]").click();
  for (const [index, value, count] of [
    [0, "1ère Génération : Kanto", 1],
    [1, "Commune", 1],
    [2, "Feu", 1],
    [1, "Shiny", 0],
  ] as const) {
    await filters.nth(index).click();
    if (index === 0)
      await page.getByRole("radio", { name: value, exact: true }).click();
    else {
      const modal = page.getByRole("dialog");
      if (value === "Shiny")
        await modal
          .getByRole("button", { name: "Commune", exact: true })
          .click();
      await modal.getByRole("button", { name: value, exact: true }).click();
      await modal.getByRole("button", { name: /Voir les résultats/ }).click();
    }
    await expect(images).toHaveCount(count);
    if (value === "Commune") {
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Cartes", exact: true }).click();
      await expect(images).toHaveCount(count);
      await page.locator("#collection [aria-controls=album-filters]").click();
    }
  }
  await page.keyboard.press("Escape");
  await tabs.first().click();
  await page.getByRole("button", { name: "Johto", exact: true }).click();
  await page.locator('[data-collection="02"]').click();
  await page.locator("[data-picker] button").first().click();
  const seal = page.locator("[data-seal]");
  await seal.click();
  await expect(page.locator("[data-stock]")).toHaveText("0", {
    timeout: 30000,
  });
  await seal.hover({ trial: true });
  const box = (await seal.boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + 22);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 10, box.y + 22, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator("[data-stock]")).toHaveText("0");
  await expect(page.locator("[data-pile]")).toBeVisible();
  for (let i = 1; i <= 6; i++) {
    await expect(page.locator("#opening [aria-live]")).toContainText(
      i + " / 6",
    );
    await page.mouse.click(8, 8);
  }
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("pokemon-collection-v1")!).counts[
          "387"
        ],
    ),
  ).toBe(1);
  const prompt = page.getByRole("dialog", { name: "Sauvegarde ta collection" });
  await expect(prompt).toBeVisible();
  await expect(prompt.getByText("Continuer avec Google")).toBeEnabled({
    enabled: new URL(page.url()).origin === "http://localhost:3000",
  });
  await prompt.getByText("Continuer en invité").click();
  await expect(prompt).toHaveCount(0);
  await expect(page.locator("[data-hand-card]")).toHaveCount(6);
  expect(
    await page.evaluate(() => localStorage.getItem("pokemon-guest-singles-v1")),
  ).toBe("5");
});

for (const [id, region, total] of [
  ["02", "Johto", 100],
  ["03", "Hoenn", 135],
] as const) {
  test(
    "generation progress and packs " + region,
    async ({ page }, testInfo) => {
      test.skip(!process.env.POKEMON_DEMO);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript(() => {
        localStorage.setItem("analytics_consent", "denied");
        if (localStorage.getItem("pokemon-collection-v1")) return;
        localStorage.setItem(
          "pokemon-collection-v1",
          JSON.stringify({
            since: Date.now(),
            spent: 0,
            counts: { "4": 3, "-4": 1, "-25": 1 },
          }),
        );
      });
      await page.goto("/pokemon");
      const progress = page.locator("[data-progress]");
      await expect(progress).toHaveText("2/151", { timeout: 30000 });
      const dot = page.getByRole("button", { name: region, exact: true });
      await dot.click();
      await expect(progress).toHaveText("0/" + total);
      const cover = page.locator('[data-collection="' + id + '"]');
      await expect(cover).toContainText("6 cartes");
      await page.screenshot({ path: testInfo.outputPath(region + ".png") });
      await cover.click();
      await page.locator("[data-picker] button").first().click();
      await page.locator("[data-pack-front]").click();
      await expect(page.locator("[data-stock]")).toHaveText("19");
      await page.reload();
      await dot.click();
      await expect(progress).toHaveText("6/" + total);
      await page.locator("main nav button").nth(1).click();
      await expect(page.locator("#collection")).toContainText("8 / 386");
      await page.locator("#collection [aria-controls=album-filters]").click();
      await page.locator("#collection [data-choice]").first().click();
      await page
        .getByRole("radio", {
          name: Number(id) + "ème Génération : " + region,
          exact: true,
        })
        .click();
      const images = page.locator("#collection img");
      await expect(images).toHaveCount(6);
      for (const src of await images.evaluateAll((nodes) =>
        nodes.map((el) => el.getAttribute("src")!),
      )) {
        expect(spriteRegion(src)).toBe(Number(id));
      }
    },
  );
}

test("ten packs, stack, summary and replay", async ({ page }, testInfo) => {
  test.skip(!process.env.POKEMON_DEMO);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/pokemon");
  await page.getByRole("button", { name: "10 boosters", exact: true }).click();
  await expect(page.locator("[data-picker], [data-hold]")).toHaveCount(0);
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const pulls = document.querySelectorAll<HTMLElement>(
        "[data-phase=show] [data-pull]",
      );
      if (pulls.length !== 6) return;
      const front = pulls[0].getBoundingClientRect();
      document.body.dataset.firstDeal = JSON.stringify({
        width: front.width,
        center: front.left + front.width / 2,
        visible: Array.from(pulls).filter(
          (node) => getComputedStyle(node).opacity === "1",
        ).length,
      });
      observer.disconnect();
    });
    observer.observe(document.body, { subtree: true, childList: true });
  });
  const cut = page.locator("[data-packet='1'] [data-seal]");
  const wrapper = page.locator("[data-packet='1'] [data-wrapper]");
  const contour = () => wrapper.evaluate((el) => getComputedStyle(el).clipPath);
  const intact = await contour();
  const box = (await cut.boundingBox())!;
  await expect(page.locator("[data-seal][data-hint]")).toHaveCount(1);
  const mid = box.y + box.height / 2 + box.width * 0.34;
  expect(
    Math.abs(mid / (await page.evaluate(() => innerHeight)) - 0.6),
  ).toBeLessThan(0.01);
  await page.mouse.move(box.x + 6, box.y + 22);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.29, box.y + 14, { steps: 5 });
  await expect(page.locator("[data-cut-trace]")).toBeVisible();
  expect(await contour()).not.toBe(intact);
  await page.mouse.up();
  await expect.poll(contour).toBe(intact);
  await expect(cut).toHaveAttribute("data-hint", "true");
  await expect(page.locator("[data-stock]")).toHaveText("10");
  await page.mouse.move(box.x + box.width * 0.78, box.y + 22);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.47, box.y + 14, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator("[data-cut-trace]")).toHaveCount(0);
  await expect(page.locator("[data-cut-guide]:visible")).toHaveCount(0);
  const layers = await page
    .locator("[data-packet]")
    .evaluateAll((nodes) =>
      nodes.map((node) => Number(getComputedStyle(node).zIndex)),
    );
  expect(
    await page.evaluate(() => localStorage.getItem("pokemon-guest-singles-v1")),
  ).toBeNull();
  expect(layers).toHaveLength(10);
  expect(layers.every((layer, i) => i === 0 || layer < layers[i - 1])).toBe(
    true,
  );
  let firstPacketY = 0;
  for (let n = 1; n <= 10; n++) {
    await expect(
      page.locator(`[data-packet="${n}"][data-open="true"]`),
    ).toHaveCount(1);
    if ([2, 5, 8].includes(n)) {
      const first = await page.locator('[data-packet="1"]').boundingBox();
      expect(first!.y).toBeGreaterThan(firstPacketY);
      firstPacketY = first!.y;
    }
    if (n === 5) {
      expect(
        await page
          .locator('[data-packet="2"] [data-seam]')
          .evaluate(
            (el) =>
              getComputedStyle(el).opacity === "1" &&
              el.getBoundingClientRect().left > innerWidth,
          ),
      ).toBe(true);
    }
    await expect(page.locator("[data-pull]")).toHaveCount(0);
  }
  await expect(page.locator("[data-stock]")).toHaveText("10");
  await expect(page.locator("[data-pull]")).toHaveCount(6);
  const firstDeal = JSON.parse(
    (await page.locator("body").getAttribute("data-first-deal"))!,
  );
  expect(firstDeal.visible).toBe(1);
  expect(
    Math.abs(firstDeal.center - page.viewportSize()!.width / 2),
  ).toBeLessThan(3);
  const advance = page.locator("[data-advance]");
  const footerNext = page.getByRole("button", {
    name: "Booster suivant",
    exact: true,
  });
  await expect(footerNext).toBeDisabled();
  await expect(advance).toBeDisabled();
  await advance.evaluate((button) => (button as HTMLButtonElement).click());
  const elapsed = await page
    .locator("[data-phase=show]")
    .evaluate(async (round) => {
      const animations = Array.from(
        round.querySelectorAll("[data-pull]"),
      ).flatMap((card) => card.getAnimations());
      await Promise.all(animations.map((animation) => animation.finished));
      const start = performance.now();
      const button = round.querySelector<HTMLButtonElement>("[data-advance]")!;
      if (!button.disabled) return 0;
      return new Promise<number>((resolve) => {
        const observer = new MutationObserver(() => {
          if (button.disabled) return;
          observer.disconnect();
          resolve(performance.now() - start);
        });
        observer.observe(button, {
          attributes: true,
          attributeFilter: ["disabled"],
        });
      });
    });
  expect(elapsed).toBeLessThan(400);
  await expect(footerNext).toBeEnabled();
  expect(
    (await page.locator("[data-pull]").first().boundingBox())!.width,
  ).toBeLessThan(firstDeal.width);
  await expect(page.locator("[data-batch]")).toHaveAttribute("data-batch", "1");
  expect(
    await page.locator("meta[name=viewport]").getAttribute("content"),
  ).toContain("viewport-fit=cover");
  expect(
    await page.locator("[data-batch-halo]").evaluate((el) => {
      const rect = el.getBoundingClientRect();
      return (
        rect.left <= 0 &&
        rect.top <= 0 &&
        rect.right >= innerWidth &&
        rect.bottom >= innerHeight
      );
    }),
  ).toBe(true);
  await checkRows(page.locator("[data-pull]"));
  await page.screenshot({ path: testInfo.outputPath("six.png"), scale: "css" });
  for (let n = 1; n <= (testInfo.project.name === "chromium" ? 10 : 1); n++) {
    const recap = page.locator(`[data-batch="${n}"] [data-phase="show"]`);
    await expect(recap).toBeVisible();
    const ranks = await recap
      .locator("[data-pull] [data-rank]")
      .evaluateAll((nodes) =>
        nodes.map((el) => ({
          rank: Number(el.getAttribute("data-rank")),
          shiny: el.getAttribute("data-shiny") === "true",
        })),
      );
    expect(ranks).toHaveLength(6);
    const shiny = ranks.some((c) => c.shiny);
    const highest = Math.max(
      ...ranks.filter((c) => c.shiny === shiny).map((c) => c.rank),
    );
    const scene = recap.locator("[data-batch-halo]");
    await expect(scene).toHaveAttribute(
      "data-rarity",
      ["common", "uncommon", "rare", "epic", "legend", "ultra"][highest],
    );
    expect(await scene.getAttribute("data-shiny-scene")).toBe(
      shiny ? "true" : null,
    );
    await expect(page.locator("[data-packet]")).toHaveCount(0);
    if (n === 1) {
      await checkPreview(recap.locator("[data-pull]").first());
      await expect(recap).toBeVisible();
    }
    const next = page
      .locator("[data-pack-footer]")
      .getByText(n === 10 ? "Voir le récap" : "Booster suivant", {
        exact: true,
      });
    await expect(next).toBeVisible();
    if (n === 1) {
      const bounds = (await next.boundingBox())!;
      expect(
        Math.abs(bounds.x + bounds.width / 2 - page.viewportSize()!.width / 2),
      ).toBeLessThan(2);
      expect(bounds.y).toBeGreaterThan(
        await recap
          .locator("[data-pull]")
          .last()
          .evaluate((el) => el.getBoundingClientRect().bottom),
      );
    }
    if (n === 3)
      await recap.locator("[data-advance]").click({ position: { x: 2, y: 2 } });
    else await next.click();
  }
  if (testInfo.project.name !== "chromium") {
    await expect(page.locator('[data-batch="2"]')).toBeVisible();
    await page.getByRole("button", { name: "Voir le récap" }).click();
  }
  await expect(page.locator("[data-pull]")).toHaveCount(60);
  await checkPreview(page.locator("[data-pull]").first());
  await expect(page.locator("[data-recap-actions] button")).toHaveCount(1);
  const finishBox = (await page
    .locator("[data-recap-actions] > button")
    .boundingBox())!;
  expect(finishBox.width).toBeLessThanOrEqual(360);
  expect(
    Math.abs(
      finishBox.x + finishBox.width / 2 - page.viewportSize()!.width / 2,
    ),
  ).toBeLessThan(1);
  const bottomGap = await page
    .locator("[data-recap-actions]")
    .evaluate((el) => innerHeight - el.getBoundingClientRect().bottom);
  expect(bottomGap).toBeGreaterThanOrEqual(0);
  expect(bottomGap).toBeLessThanOrEqual(36);
  await page.screenshot({ path: testInfo.outputPath("summary.png") });
  await page.getByText("Terminer", { exact: true }).click();
  await expect(page.locator("[data-ten]")).toBeEnabled();
  await page.reload();
  await expect(page.locator("[data-stock]")).toHaveText("10");
  const counts = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("pokemon-collection-v1")!)
        .counts as Record<string, number>,
  );
  expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(60);
  expect(errors).toEqual([]);
});

test("account menu, theme and shop gifts", async ({ page }, testInfo) => {
  test.skip(!process.env.POKEMON_DEMO);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/pokemon");
  const stock = page.locator("[data-stock]");
  await expect(stock).toHaveText("20", { timeout: 30000 });
  const trigger = page.locator("main header button[aria-expanded]");
  await trigger.click();
  await expect(trigger).toHaveText("Menu");
  await expect(page.locator("main header [data-avatar]")).toHaveCount(0);
  await expect(page.getByText("Mon profil", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Se déconnecter", { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page.getByRole("button", { name: "Continuer en invité" }).click();
  await trigger.click();
  await page.getByRole("button", { name: "Paramètres" }).click();
  const choices = page.locator("#settings [data-choice]");
  await expect(choices).toHaveCount(2);
  await expect(page.locator("#settings")).not.toContainText("Illustrations");
  await choices.first().click();
  const panel = page.getByRole("dialog");
  await expect
    .poll(async () => {
      const box = await panel.boundingBox();
      return box
        ? Math.abs(box.y + box.height / 2 - page.viewportSize()!.height / 2)
        : Infinity;
    })
    .toBeLessThan(3);
  await page.keyboard.press("Escape");
  await choices.last().click();
  await page.getByRole("radio", { name: "Fun" }).click();
  await expect(choices.last()).toHaveText("Fun");
  await choices.last().click();
  await page.getByRole("radio").first().click();
  await choices.first().click();
  await page.keyboard.press("Escape");
  await expect(choices.first()).toBeFocused();
  await page.locator("main nav button").first().click();
  await trigger.click();
  const toggle = page.getByRole("switch", { name: "Mode sombre" });
  const wasDark = await toggle.isChecked();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", String(!wasDark));
  await expect(page.locator("html")).toHaveClass(wasDark ? /light/ : /dark/);
  await page.waitForTimeout(500);
  await page.screenshot({ path: testInfo.outputPath("menu.png") });
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Johto", exact: true }).click();
  const shop = page.getByRole("button", { name: "Boutique" });
  await shop.click();
  const coins = page.locator("[data-balance]");
  const refill = page.locator("[data-refill]");
  await expect(coins).toHaveText("500 PokéCoins");
  await page.locator('[data-add-packs="5"]').click();
  await expect(coins).toHaveText("0 PokéCoins");
  await expect(page.locator('[data-add-packs="5"]')).toBeDisabled();
  await expect(page.locator("[data-shiny-gift]")).toBeDisabled();
  await refill.click();
  await expect(coins).toHaveText("250 PokéCoins");
  await expect(page.getByText("250 PokéCoins ajoutés")).toBeVisible();
  const single = page.locator('[data-add-packs="1"]');
  await expect(single).toContainText("150 PokéCoins");
  await single.click();
  const toast = page.locator("main nav [role=status]");
  await expect(toast).toHaveText("1 booster ajouté");
  const toastBox = (await toast.boundingBox())!;
  const bar = (await page.locator("main nav").boundingBox())!;
  expect(toastBox.y + toastBox.height).toBeLessThan(bar.y);
  expect(
    Math.abs(toastBox.x + toastBox.width / 2 - bar.x - bar.width / 2),
  ).toBeLessThan(1);
  await expect(toast).toBeHidden({ timeout: 6000 });
  await expect(single).toBeDisabled();
  await expect(coins).toHaveText("100 PokéCoins");
  await expect(refill).toBeDisabled();
  await page.evaluate(() => {
    const key = "pokemon-collection-v1";
    const album = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...album, coins: 1500 }));
  });
  await page.reload();
  await page.getByRole("button", { name: "Johto", exact: true }).click();
  await shop.click();
  await expect(refill).toBeDisabled();
  await expect(coins).toHaveText("1500 PokéCoins");
  await expect(stock).toHaveText("26");
  await page.screenshot({ path: testInfo.outputPath("store.png") });
  await expect(page.locator("[data-shiny-gift]")).toContainText("Johto");
  await page.locator("[data-shiny-gift]").click();
  await expect(page.locator("[data-pile]")).toBeVisible({ timeout: 15000 });
  const counts = await page.evaluate(
    () => JSON.parse(localStorage.getItem("pokemon-collection-v1")!).counts,
  );
  const ids = Object.keys(counts).map(Number);
  expect(
    await page.evaluate(() => localStorage.getItem("pokemon-guest-singles-v1")),
  ).toBeNull();
  expect(ids).toHaveLength(6);
  expect(ids.some((id) => id < 0)).toBeTruthy();
  expect(ids.every((id) => regionOf(id) === 2)).toBeTruthy();
  await expect(stock).toHaveText("26");
  await page.reload();
  await expect(stock).toHaveText("26");
  await expect(page.locator("html")).toHaveClass(wasDark ? /light/ : /dark/);
  await trigger.click();
  await toggle.press("Space");
  await expect(toggle).toHaveAttribute("aria-checked", String(wasDark));
  await page.locator("main header span[title]").click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await shop.click();
  await expect(page.locator("[data-god-gift]")).toContainText("Kanto");
  await expect(refill).toBeDisabled();
  await expect(coins).toHaveText("1250 PokéCoins");
  await page.locator("[data-god-gift]").click();
  await expect(coins).toHaveText("250 PokéCoins");
  await expect(page.locator("[data-god-reveal]")).toHaveCount(0);
  await expect(page.locator("[data-pile]")).toBeVisible({ timeout: 15000 });
  await expect(stock).toHaveText("26");
  const after = await page.evaluate(
    () => JSON.parse(localStorage.getItem("pokemon-collection-v1")!).counts,
  );
  const added = Object.keys(after)
    .filter((k) => after[k] > (counts[k] ?? 0))
    .map(Number);
  expect(added).toHaveLength(6);
  expect(added.some((id) => id < 0)).toBeTruthy();
  const ranks = added
    .map(Math.abs)
    .map(
      (id) =>
        specials.find((e) => e.id === id && e.generation === 1)?.rank ??
        (id === 151 ? 5 : [144, 145, 146, 150].includes(id) ? 4 : 0),
    );
  expect(ranks.sort()).toEqual([4, 4, 4, 4, 5, 5]);
  expect(errors).toEqual([]);
});

test("settings language", async ({ page }) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.goto("/pokemon#settings");
  await page.locator("#settings [data-choice]").first().click();
  await page.getByRole("radio", { name: "English" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible({
    timeout: 30000,
  });
  await expect(page.locator("#settings [data-choice]").first()).toHaveText(
    "English",
  );
});

test("five sprites per row, independent generations and shiny filter", async ({
  page,
}, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() => {
    localStorage.setItem("analytics_consent", "denied");
    localStorage.setItem(
      "pokemon-collection-v1",
      JSON.stringify({
        since: Date.now(),
        spent: 0,
        counts: {
          "1": 1,
          "2": 1,
          "3": 1,
          "4": 1,
          "5": 1,
          "6": 1,
          "-6": 1,
          "152": 1,
          "153": 1,
        },
      }),
    );
  });
  await page.goto("/pokemon");
  await page.locator("main nav button").nth(1).click();
  const collection = page.locator("#collection");
  const filters = collection.locator("[data-choice]");
  const display = collection.getByRole("button", { name: /^Affichage ·/ });
  const menu = collection.getByRole("button", { name: /^Filtres/ });
  await expect(
    collection.getByRole("button", { name: "Images", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  const triggers = collection.locator('[data-slot="accordion-trigger"]');
  await expect(triggers).toHaveCount(3);
  const imgs = collection.locator("img");
  await expect(imgs).toHaveCount(8);
  await expect(triggers.first()).toContainText("6/151");
  await expect(triggers.nth(1)).toContainText("2/100");
  await expect(collection.locator("[data-missing]")).toHaveCount(378);
  await menu.click();
  await expect(display).toContainText("Toutes les cartes");
  const reset = collection.getByRole("button", {
    name: "Réinitialiser les filtres",
    exact: true,
  });
  await expect(reset).toBeDisabled();
  await display.click();
  await page.getByRole("radio", { name: "Cartes obtenues" }).click();
  await expect(collection.locator("[data-missing]")).toHaveCount(0);
  await reset.click();
  await expect(display).toContainText("Toutes les cartes");
  await expect(collection.locator("[data-missing]")).toHaveCount(378);
  await expect(collection.getByText("Variante", { exact: true })).toHaveCount(
    0,
  );
  await expect(collection.getByText("Formes", { exact: true })).toHaveCount(0);
  await display.click();
  await page
    .getByRole("radio", { name: "Cartes manquantes uniquement" })
    .click();
  await expect(imgs).toHaveCount(0);
  await expect(collection.locator("[data-missing]")).toHaveCount(378);
  await display.click();
  await page.getByRole("radio", { name: "Toutes les cartes" }).click();
  await menu.click();
  const gaps = collection.locator("[data-missing]");
  await expect(gaps).toHaveCount(378);
  await expect(gaps.first()).toHaveText("#0007");
  await expect(gaps.last()).toHaveText("#0386");
  await expect(gaps.locator("img")).toHaveCount(0);
  await expect
    .poll(() =>
      imgs.evaluateAll(
        (nodes) =>
          nodes.filter(
            (n) =>
              n.getBoundingClientRect().top ===
              nodes[0].getBoundingClientRect().top,
          ).length,
      ),
    )
    .toBe(5);
  await page.screenshot({ path: info.outputPath("images.png"), scale: "css" });
  await triggers.first().click();
  await expect(imgs).toHaveCount(2);
  await triggers.first().click();
  await menu.click();
  await expect(filters.first()).toHaveText("Toutes");
  await filters.nth(1).click();
  const modal = page.getByRole("dialog");
  const chip = (name: string) =>
    modal.getByRole("button", { name, exact: true });
  await chip("Shiny").click();
  await chip("Commune").click();
  await chip("Feu").click();
  await chip("Plante").click();
  await expect(modal.locator("[aria-pressed=true]")).toHaveCount(4);
  await page.screenshot({ path: info.outputPath("many.png"), scale: "css" });
  await modal.getByRole("button", { name: /Voir les résultats/ }).click();
  await expect(imgs).toHaveCount(4);
  await filters.nth(1).click();
  await expect(modal.locator("[aria-pressed=true]")).toHaveCount(4);
  await chip("Réinitialiser les filtres").click();
  await chip("Shiny").click();
  await modal.getByRole("button", { name: /Voir les résultats/ }).click();
  await menu.click();
  await expect(imgs).toHaveCount(1);
  await expect(triggers.first()).toContainText("1/151");
  await expect(triggers.nth(1)).toContainText("0/100");
  await expect(collection.locator("[data-missing]")).toHaveCount(385);
  await expect(imgs.first()).toHaveAttribute("src", /shiny\/6\./);
  await imgs.first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog").getByRole("switch")).toHaveCount(0);
  await expect(page.locator('img[src*="charizard-mega-x"]')).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.reload();
  await page.locator("main nav button").nth(1).click();
  await expect(
    collection.getByRole("button", { name: "Images", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("launch stays readable and changes on reload", async ({ page }, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/pokemon", { waitUntil: "domcontentloaded" });
  const splash = page.locator("[data-launch]");
  const line = splash.locator("p");
  await expect(line).toBeVisible({ timeout: 30000 });
  const first = await line.innerText();
  const src = await splash.locator("img").getAttribute("src");
  await expect(splash.getByRole("progressbar")).toBeVisible();
  await expect(splash.locator("img")).toHaveJSProperty("complete", true);
  await page.screenshot({ path: info.outputPath("launch.png"), scale: "css" });
  await expect(splash).toHaveCount(0);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(line).toBeVisible();
  expect(await line.innerText()).not.toBe(first);
  expect(await splash.locator("img").getAttribute("src")).not.toBe(src);
  await page.waitForTimeout(1700);
  await expect(line).toBeVisible();
  await expect(page.locator("[data-stock]")).toBeVisible();
});

test("only discovered special cards occupy extra Pokédex slots", async ({
  page,
}, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() => {
    localStorage.setItem("analytics_consent", "denied");
    localStorage.setItem(
      "pokemon-collection-v1",
      JSON.stringify({
        since: Date.now(),
        spent: 0,
        counts: { "6": 1, "-30034": 1, "7": 1, "30115": 1 },
      }),
    );
  });
  await page.goto("/pokemon");
  await page.locator("main nav button").nth(1).click();
  const collection = page.locator("#collection");
  await expect(collection).toContainText("3 / 386");
  for (const node of [collection, page.locator("main header")]) {
    expect(
      await node.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return Math.min(r.left, innerWidth - r.right);
      }),
    ).toBeGreaterThanOrEqual(16);
  }
  await expect(collection.locator("img")).toHaveCount(3);
  await expect(collection.locator("img").nth(1)).toHaveAttribute(
    "src",
    /shiny\/charizard-mega-x/,
  );
  const menu = collection.getByRole("button", { name: /^Filtres/ });
  await menu.click();
  const picker = collection.getByRole("button", { name: /^Rareté/ });
  await picker.click();
  const dialog = page.getByRole("dialog");
  const secret = dialog.getByRole("button", { name: "Secrète", exact: true });
  const apply = dialog.getByRole("button", { name: /Voir les résultats/ });
  await secret.click();
  await expect(apply).toHaveText("Voir les résultats · 1");
  await apply.click();
  await expect(collection.locator("img")).toHaveCount(1);
  await expect(collection.locator("img")).toHaveAttribute(
    "src",
    /shiny\/charizard-mega-x/,
  );
  await picker.click();
  await dialog.getByRole("button", { name: "Shiny", exact: true }).click();
  await expect(apply).toHaveText("Voir les résultats · 387");
  await secret.click();
  await expect(apply).toHaveText("Voir les résultats · 387");
  await dialog
    .getByRole("button", { name: "Réinitialiser les filtres" })
    .click();
  await apply.click();
  const group = collection.getByRole("button", { name: /^Formes ·/ });
  await expect(group).toBeVisible();
  await page.waitForTimeout(600);
  await page.screenshot({ path: info.outputPath("filters.png"), scale: "css" });
  await group.click();
  await expect(page.getByRole("radio", { name: "Gigamax" })).toHaveCount(0);
  await page.getByRole("radio", { name: "Méga", exact: true }).click();
  await expect(collection.locator("img")).toHaveCount(1);
  await collection
    .getByRole("button", { name: "Réinitialiser les filtres", exact: true })
    .click();
  await expect(
    collection.getByRole("button", { name: /^Affichage ·/ }),
  ).toContainText("Toutes les cartes");
  await menu.click();
  await expect(collection.locator("[data-missing]")).toHaveCount(384);
  await expect(
    collection.locator('[src*="mega-y"],[src*="alola"]'),
  ).toHaveCount(0);
  for (const name of ["Liste", "Cartes", "Images"]) {
    await collection.getByRole("button", { name, exact: true }).click();
    await expect(collection.locator("[data-missing]")).toHaveCount(384);
    if (name === "Cartes") {
      const badge = collection.locator("[data-secret-badge]");
      const dot = collection.locator("[data-rarity-dot]").first();
      const bounds = (await badge.boundingBox())!;
      expect(bounds.width).toBeCloseTo(bounds.height, 1);
      expect(bounds.width).toBeCloseTo((await dot.boundingBox())!.width, 1);
      await expect(badge).toHaveCSS("border-radius", "50%");
      await expect(
        collection.locator("[data-secret] [data-shiny-star]"),
      ).toBeVisible();
    }
  }
  await collection.locator("img").nth(1).click();
  await expect(page.getByRole("dialog")).toContainText("Dracaufeu · Méga X");
  await expect(
    page.getByRole("dialog").locator("[data-secret]").first(),
  ).toContainText("Secrète");
  await page.screenshot({ path: info.outputPath("mega.png"), scale: "css" });
});

test("opening odds list released cards independently of the album", async ({
  page,
}, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/pokemon");
  const header = page.locator("main header");
  const menu = header.locator("button[aria-expanded]");
  await menu.click();
  await expect(
    header.getByRole("button", { name: "Paramètres" }),
  ).toBeVisible();
  await header
    .getByRole("button", { name: "Probabilités d’obtention" })
    .click();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(page).toHaveURL(/#odds$/);
  await page.reload();
  const panel = page.locator("#odds");
  const rows = panel.locator("tbody tr");
  await expect(rows).toHaveCount(473);
  await expect(panel).not.toContainText(/Alola|Galar|Hisui|Paldea/);
  await expect(
    panel.getByText("Shiny par carte", { exact: false }),
  ).toHaveCount(1);
  await expect(panel.getByText("Dracaufeu · Méga X")).toBeAttached();
  await rows
    .first()
    .locator("img")
    .evaluate((el) => (el as HTMLImageElement).decode());
  await page.screenshot({ path: info.outputPath("rates.png"), scale: "css" });
  await panel.getByRole("searchbox").fill("dracaufeu");
  await expect(rows).toHaveCount(4);
  await panel.locator("[data-choice]").last().click();
  await page.getByRole("radio", { name: "Ultra rare", exact: true }).click();
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText("0,0646");
  await panel.getByRole("searchbox").fill("");
  await panel.locator("[data-choice]").first().click();
  await page.getByRole("radio", { name: "Johto", exact: true }).click();
  await expect(rows).toHaveCount(10);
  expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await expect(panel.getByRole("button", { name: "Paramètres" })).toHaveCount(
    0,
  );
  await menu.click();
  await header.getByRole("button", { name: "Paramètres" }).click();
  await expect(
    page
      .locator("#settings")
      .getByRole("button", { name: "Probabilités d’obtention" }),
  ).toHaveCount(0);
  await expect(page.locator("#settings")).toBeVisible();
});

test("collection menu covers filters and market stays available to guests", async ({
  page,
}) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/pokemon");
  await page.locator("main nav button").nth(1).click();
  const header = page.locator("main header button[aria-expanded]");
  await header.click();
  await expect(
    page.getByRole("button", { name: "Se connecter", exact: true }),
  ).toBeVisible();
  const filters = page.locator("#collection [aria-controls=album-filters]");
  await expect
    .poll(() =>
      filters.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return !!document
          .elementFromPoint(rect.right - 30, rect.top + rect.height / 2)
          ?.closest("header");
      }),
    )
    .toBe(true);
  await header.click();
  const fab = page.locator("#collection [data-goo-menu]");
  await fab.getByRole("button", { name: "Marché" }).click();
  await expect(
    fab.getByRole("button", { name: "Acheter une carte" }),
  ).toBeVisible();
  await fab.getByRole("button", { name: "Vendre mes doublons" }).click();
  await expect(page.getByText(/Tes doublons apparaîtront/)).toBeVisible();
  await page.keyboard.press("Escape");
  await fab.getByRole("button", { name: "Marché" }).click();
  await fab.getByRole("button", { name: "Vendre aux enchères" }).click();
  await expect(
    page.getByRole("button", { name: "Continuer en invité" }),
  ).toBeVisible();
});

test("profile with trading disabled and illustrated avatar", async ({
  page,
}, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  const user = { id: "10000000-0000-4000-8000-000000000000" };
  const album = {
    counts: {
      ...Object.fromEntries(Array.from({ length: 64 }, (_, i) => [i + 1, 1])),
      "-25": 1,
      "150": 1,
      "30034": 1,
    },
    since: Date.now(),
    spent: 0,
  };
  let avatar = -25;
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.route("**/api/pokemon/account/*", async (route) => {
    if (route.request().url().endsWith("/album"))
      return route.fulfill({
        json: { user, managed: false, trades: false, album, revision: 1 },
      });
    expect(route.request().url()).toMatch(/account\/profile$/);
    const body = route.request().postDataJSON();
    if (body.op === "profile") avatar = body.avatar;
    await route.fulfill({
      json: {
        profile: { name: "Alex", code: "0123456789AB", avatar },
        links: [],
        offers: [],
        ok: true,
        album,
        revision: 1,
      },
    });
  });
  await page.goto("/pokemon");
  const header = page.locator("main header");
  await expect(
    header.locator('[data-avatar] [data-still="vortex"]'),
  ).toBeVisible({ timeout: 30000 });
  await header.locator("button[aria-expanded]").click();
  await page.getByRole("button", { name: "Mon profil" }).click();
  await expect(page.getByLabel(/Pseudo public/)).toHaveValue("Alex");
  const change = page.getByRole("button", { name: "Changer de carte" });
  const remove = page.getByRole("button", { name: "Retirer l’avatar" });
  await expect(page.locator("fieldset [data-rank]")).toHaveCount(0);
  await expect(remove).toBeVisible();
  expect((await change.boundingBox())!.y).toBeCloseTo(
    (await remove.boundingBox())!.y,
    0,
  );
  await page.screenshot({ path: info.outputPath("profile.png"), scale: "css" });
  await remove.click();
  await expect(remove).toHaveCount(0);
  await page.getByRole("button", { name: "Choisir une carte" }).click();
  const tiles = page.getByRole("dialog").locator("button[aria-pressed]");
  await expect(tiles).toHaveCount(67);
  expect(
    await tiles.evaluateAll((nodes) =>
      nodes.every((node) => {
        const rect = node.getBoundingClientRect();
        return (
          !node.textContent &&
          !!node.querySelector("img") &&
          rect.height >= 44 &&
          Math.abs(rect.height - rect.width) < 1
        );
      }),
    ),
  ).toBe(true);
  await page.screenshot({ path: info.outputPath("tiles.png"), scale: "css" });
  await page.getByRole("dialog").getByRole("searchbox").fill("Mewtwo");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Mewtwo" })
    .click();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(
    header.locator('[data-avatar] [data-still="prism"]'),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath("avatar.png"), scale: "css" });
});

test("about page opens from Menu and survives reload", async ({
  page,
}, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/pokemon");
  await page.locator("main header button[aria-expanded]").click();
  await page.getByRole("button", { name: "À propos" }).click();
  await expect(page).toHaveURL(/#about$/);
  const about = page.locator("#about");
  await expect(about).toContainText(
    "Ce projet est un jeu de fan gratuit et non officiel.",
  );
  await expect(about).toContainText(
    "Pokémon © Nintendo, Creatures, GAME FREAK, The Pokémon Company.",
  );
  await expect(about.getByRole("link")).toHaveAttribute(
    "href",
    "https://portfolio.mtmd.fr/",
  );
  await page.reload();
  await expect(about).toBeVisible({ timeout: 30000 });
  await page.screenshot({ path: info.outputPath("about.png"), scale: "css" });
  await page.locator("main nav button").first().click();
  await expect(about).toHaveCount(0);
});

test("Kanto counts twelve secrets above the base 151", async ({ page }) => {
  test.skip(!process.env.POKEMON_DEMO);
  const ids = [
    ...Array.from({ length: 151 }, (_, i) => i + 1),
    ...specials
      .filter((row) => row.generation === 1)
      .slice(0, 12)
      .map((row) => row.id),
  ];
  await page.addInitScript((ids) => {
    localStorage.setItem("analytics_consent", "denied");
    localStorage.setItem(
      "pokemon-collection-v1",
      JSON.stringify({
        since: Date.now(),
        spent: 0,
        counts: Object.fromEntries(ids.map((id) => [id, 1])),
      }),
    );
  }, ids);
  await page.goto("/pokemon");
  await expect(page.locator("[data-progress]")).toHaveText("163/151", {
    timeout: 30000,
  });
  await page.locator("main nav button").nth(1).click();
  await expect(page.locator("#collection")).toContainText("163 / 386");
  await expect(page.locator("#collection")).toContainText("163/151");
});

test("HoloCard only lights up the inspected card", async ({ page }, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    localStorage.setItem("analytics_consent", "denied");
    localStorage.setItem(
      "pokemon-collection-v1",
      JSON.stringify({
        counts: { "30034": 1, "-25": 1, "150": 1, "151": 1 },
        spent: 0,
        since: Date.now(),
      }),
    );
  });
  await page.goto("/pokemon");
  await page.locator("main nav button").nth(1).click();
  const album = page.locator("#collection");
  await album.getByRole("button", { name: "Cartes", exact: true }).click();
  await expect(album.locator("canvas")).toHaveCount(0);
  for (const [index, name] of [
    "shards",
    "rainbow",
    "gold",
    "cosmos",
  ].entries()) {
    await album.locator("img").nth(index).click();
    const dialog = page.getByRole("dialog");
    const holo = dialog.locator('[data-holo="' + name + '"]');
    await expect(holo.locator("canvas")).toBeVisible({ timeout: 15000 });
    if (
      await holo
        .locator("canvas")
        .evaluate((el) => !!(el as HTMLCanvasElement).getContext("webgl2"))
    )
      await expect(holo).toHaveAttribute("data-ready", "");
    await page.mouse.move(150, 210);
    await page.screenshot({
      path: info.outputPath(name + ".png"),
      scale: "css",
    });
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  }
});

test("instant duplicate sale, cancellation and pack bundles", async ({
  page,
}, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() => {
    localStorage.setItem("analytics_consent", "denied");
    if (!localStorage.getItem("pokemon-collection-v1"))
      localStorage.setItem(
        "pokemon-collection-v1",
        JSON.stringify({
          since: Date.now(),
          spent: 0,
          coins: 10000,
          counts: { 1: 3, "-1": 2, 2: 1, 3: 2 },
        }),
      );
  });
  await page.goto("/pokemon");
  const nav = page.locator("main nav button");
  await nav.nth(1).click();
  const fab = page.locator("#collection [data-goo-menu]");
  await fab.getByRole("button", { name: "Marché" }).click();
  await fab.getByRole("button", { name: "Vendre mes doublons" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("[data-duplicate]")).toHaveCount(3);
  await dialog.locator('[data-duplicate="1"]').click();
  await dialog.locator('[data-duplicate="-1"]').click();
  await expect(dialog.locator("output")).toHaveText("+1020 PokéCoins");
  await page.screenshot({
    path: info.outputPath("duplicates.png"),
    scale: "css",
  });
  await dialog.getByText("Vérifier la vente").click();
  await dialog.getByText("Annuler").click();
  await expect(dialog.locator("[aria-pressed=true]")).toHaveCount(2);
  await dialog.getByText("Vérifier la vente").click();
  await dialog.getByText("Confirmer la vente").click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText(/Vente réussie/)).toBeVisible();
  await page.reload();
  await nav.nth(3).click();
  await expect(page.locator("[data-balance]")).toHaveText("11020 PokéCoins");
  await page.locator('[data-add-packs="100"]').click();
  await page.locator('[data-add-packs="10"]').click();
  await expect(page.locator("[data-balance]")).toHaveText("20 PokéCoins");
  await expect(page.locator("[data-stock]")).toHaveText("130");
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("pokemon-collection-v1")!).counts,
    ),
  ).toEqual({ 1: 1, "-1": 1, 2: 1, 3: 2 });
});

test("Pokédex direction follows all collection views", async ({
  page,
}, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/pokemon");
  await page.locator("main nav button").nth(1).click();
  const collection = page.locator("#collection");
  const arrow = collection.locator("[data-dex-sort]");
  const first = collection.locator("[data-missing]").first();
  await expect(first).toHaveAttribute("data-missing", "1");
  await expect(arrow).toHaveAccessibleName(/décroissant/);
  await arrow.click();
  await expect(first).toHaveAttribute("data-missing", "386");
  await expect(
    collection.locator('[data-slot="accordion-trigger"]').first(),
  ).toContainText("Hoenn");
  await page.screenshot({
    path: info.outputPath("descending.png"),
    scale: "css",
  });
  for (const name of ["Liste", "Cartes"]) {
    await collection.getByRole("button", { name, exact: true }).click();
    await expect(first).toHaveAttribute("data-missing", "386");
    await arrow.click();
    await expect(first).toHaveAttribute("data-missing", "1");
    await arrow.click();
  }
});
