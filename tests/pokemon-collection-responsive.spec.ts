import { test, expect } from "@playwright/test";
test("local Pokémon collection", async ({ page, isMobile }, testInfo) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/playground/pokemon-collection");
  const grid = page.locator("#collection button:has(img)");
  await expect(grid).toHaveCount(12);
  await expect(page.locator("#collection canvas")).toHaveCount(0);
  const series = page.locator("[data-collection='01']");
  await expect(series).toContainText("Kanto");
  await page
    .locator("#opening")
    .screenshot({ path: testInfo.outputPath("series.png") });
  if (isMobile) await series.tap();
  else await series.click();
  const picker = page.locator("[data-picker]");
  await expect(series).toHaveCount(0);
  await expect(picker.locator("button")).toHaveCount(10);
  await expect(
    picker.locator('[data-series="01"] img[src="/pokemon/sprites/151.png"]'),
  ).toHaveCount(10);
  await page
    .locator("#opening")
    .screenshot({ path: testInfo.outputPath("picker.png") });
  await picker.getByRole("region").press("ArrowRight");
  await expect(picker.locator("button").nth(1)).toHaveAttribute(
    "aria-current",
    "true",
  );
  await page.waitForTimeout(150);
  const rect = (await picker.boundingBox())!;
  const cx = rect.x + rect.width / 2,
    cy = rect.y + rect.height / 2;
  if (isMobile) await page.touchscreen.tap(cx, cy);
  else await page.mouse.click(cx, cy);
  await page.waitForTimeout(550);
  await expect(picker).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("#opening [data-open]")).toContainText("01");
  const next = page.locator("#opening button").last();
  const open = page.getByRole("button", { name: "Ouvrir le booster" });
  const front = page.locator("[data-pack-front]");
  await expect(front).toBeVisible();
  await expect(page.locator("#opening").getByRole("button")).toHaveCount(1);
  await page
    .locator("#opening")
    .screenshot({ path: testInfo.outputPath("pack.png") });
  // Measure the square before the perspective transform.
  const pack = await front.locator("[data-open]").evaluate((el) => ({
    width: el.clientWidth,
    height: el.clientHeight,
  }));
  expect(pack.width).toBeGreaterThan(0);
  expect(pack.width).toBe(pack.height);
  if (isMobile) {
    await front.tap();
    await expect(front.locator("[data-seal]")).toBeVisible();
    await open.tap();
  } else {
    const seal = page.locator("[data-seal]");
    await seal.hover();
    const b = (await seal.boundingBox())!;
    await page.mouse.move(b.x + 12, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width - 12, b.y + b.height / 2, {
      steps: 10,
    });
    await page.mouse.up();
  }
  const stack = page.locator("[data-pile]");
  await expect(stack).toBeVisible({ timeout: 15000 });
  await stack.hover();
  const box = (await stack.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 18, y, { steps: 6 });
  await page.waitForTimeout(140);
  await page.mouse.up();
  await expect(page.locator("#opening [aria-live]")).toContainText("1 / 5");
  await stack.hover();
  const afterReturn = (await stack.boundingBox())!;
  await page.mouse.down();
  await page.mouse.move(
    afterReturn.x + afterReturn.width / 2 - 135,
    afterReturn.y + afterReturn.height / 2,
    { steps: 10 },
  );
  await page.mouse.up();
  await expect(page.locator("#opening [aria-live]")).toContainText("2 / 5");
  const wasDark = await page
    .locator("html")
    .evaluate((el) => el.classList.contains("dark"));
  for (let i = 2; i <= 5; i++) {
    await expect(page.locator("#opening [data-effect]")).toHaveText("Nouveau");
    await expect(page.locator("#opening [data-rarity]")).toHaveAttribute(
      "data-rarity",
      ["epic", "legend", "ultra", "epic"][i - 2],
    );
    if (i === 4) {
      // Capture the transient palette even if WebKit takes longer than the wave to paint.
      await page.locator("#opening").evaluate((root) => {
        const html = document.documentElement;
        const dark = html.classList.contains("dark");
        const observer = new MutationObserver(() => {
          const scene = root.querySelector("[data-shiny-scene]");
          if (!scene || html.classList.contains("dark") === dark) return;
          root.setAttribute(
            "data-wave-base",
            getComputedStyle(scene).getPropertyValue("--reveal-base"),
          );
          observer.disconnect();
        });
        observer.observe(html, {
          attributes: true,
          attributeFilter: ["class"],
        });
      });
    }
    if (i === 5) {
      const scene = page.locator("#opening [data-shiny-scene]");
      await expect(scene).toBeVisible();
      const opening = page.locator("#opening");
      await expect(opening).toHaveAttribute("data-wave-base", /\S/);
      const wave = await opening.getAttribute("data-wave-base");
      await expect(page.locator("html")).toHaveClass(
        wasDark ? /dark/ : /light/,
      );
      expect(
        await scene.evaluate((el) =>
          getComputedStyle(el).getPropertyValue("--reveal-base"),
        ),
      ).not.toBe(wave);
    }
    await expect(page.locator("[data-effect]")).toHaveAttribute(
      "data-effect",
      ["epic", "legend", "ultra", "shiny"][i - 2],
    );
    // Keep the simulated mouse outside the fan during its automatic pass.
    if (i === 5) {
      await page.mouse.move(0, 0);
      // Observe all five selections even when a slow browser misses a short frame.
      await page.locator("#opening").evaluate((root) => {
        const order: number[] = [];
        const observer = new MutationObserver(() => {
          const cards = Array.from(root.querySelectorAll("[data-hand-card]"));
          const front = cards.findIndex(
            (card) => card.getAttribute("data-front") === "true",
          );
          if (front < 0 || front === order.at(-1)) return;
          order.push(front);
          root.setAttribute("data-preview-order", order.join(","));
          if (order.length === 5) observer.disconnect();
        });
        observer.observe(root, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["data-front"],
        });
      });
    }
    if (i === 3) {
      if (isMobile) await stack.tap();
      else await stack.click();
    } else await page.locator('#opening [role="button"]').press("Enter");
    await expect(page.locator("#opening [aria-live]")).toContainText(
      i === 5 ? "Récapitulatif" : i + 1 + " / 5",
    );
  }
  const hand = page.locator("[data-hand]");
  const cards = hand.locator("[data-hand-card]");
  await expect(cards).toHaveCount(5);
  await expect(hand.getByText("Nouveau")).toHaveCount(5);
  await expect(hand.locator('[data-front="true"]')).toHaveCount(1);
  await expect(cards.last().locator("img")).toHaveAttribute(
    "src",
    "/pokemon/shiny/6.png",
  );
  await page.waitForTimeout(450);
  await page
    .locator("#opening")
    .screenshot({ path: testInfo.outputPath("fan.png") });
  expect(
    await cards
      .locator("img")
      .evaluateAll((images) =>
        images.map((image) => image.getAttribute("src")),
      ),
  ).toEqual(
    ["sprites/4", "sprites/6", "sprites/150", "sprites/151", "shiny/6"].map(
      (id) => `/pokemon/${id}.png`,
    ),
  );
  const positions = await cards.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().left),
  );
  expect(positions.every((x, i) => !i || x > positions[i - 1])).toBe(true);
  await expect(hand).toHaveAttribute("data-expanded", "false", {
    timeout: 7000,
  });
  await expect(page.locator("#opening")).toHaveAttribute(
    "data-preview-order",
    "0,1,2,3,4",
  );
  await expect(cards.last()).toHaveAttribute("data-front", "true");
  await page.waitForTimeout(1700);
  await expect(hand).toHaveAttribute("data-expanded", "false");
  await page
    .locator("#opening")
    .screenshot({ path: testInfo.outputPath("folded.png") });
  if (isMobile) await cards.last().tap();
  else {
    await hand.hover({ position: { x: 8, y: 8 } });
    await expect(hand).toHaveAttribute("data-expanded", "false");
    await cards.last().hover();
  }
  await expect(hand).toHaveAttribute("data-expanded", "true");
  await cards.first().focus();
  await expect(cards.first()).toHaveAttribute("data-front", "true");
  await cards.first().press("Enter");
  await expect(page.locator("[data-slot=pokemon-card-preview]")).toHaveCount(0);
  await next.focus();
  await page.mouse.move(0, 0);
  await expect(cards.last()).toHaveAttribute("data-front", "true");
  await expect(hand).toHaveAttribute("data-expanded", "false");
  await expect
    .poll(() =>
      cards.last().evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return Math.max(Math.abs(m.b) * 100, Math.abs(m.e), Math.abs(m.f));
      }),
    )
    .toBeLessThan(0.1);
  await next.click();
  await expect(page.locator("[data-picker]")).toBeVisible();
  await grid.nth(9).scrollIntoViewIfNeeded();
  if (isMobile) await grid.nth(9).tap();
  else await grid.nth(9).click();
  const flip = page.getByRole("button", { name: "Retourner la carte" });
  if (isMobile) await flip.tap();
  else await flip.press("Space");
  await expect(flip).toHaveAttribute("aria-pressed", "true");
  const dialogTypes = page.getByRole("dialog").locator("[data-type-icon]");
  await expect(dialogTypes).toHaveCount(2);
  for (const [i, id] of [10, 3].entries()) {
    await expect(dialogTypes.nth(i)).toHaveCSS(
      "background-image",
      new RegExp("/pokemon/types/" + id + "[.]png"),
    );
  }
  await expect(page.getByRole("dialog")).toContainText("Feu · Vol");
  await page.waitForTimeout(800);
  await page.screenshot({ path: testInfo.outputPath("inspection.png") });
  const family = page.getByRole("group", { name: "Famille d’évolution" });
  await expect(family.locator("[aria-current=true] img")).toHaveAttribute(
    "src",
    "/pokemon/shiny/6.png",
  );
  const shiny = page.getByRole("switch", { name: "Shiny" });
  await expect(shiny).toBeChecked();
  if (!isMobile) {
    await shiny.hover();
    await page.waitForTimeout(600);
    await expect(
      shiny.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }),
    ).resolves.toBe(true);
  }
  if (isMobile) await shiny.tap();
  else await shiny.click();
  await expect(shiny).not.toBeChecked();
  await expect(family.locator("[aria-current=true] img")).toHaveAttribute(
    "src",
    "/pokemon/sprites/6.png",
  );
  await shiny.press("Space");
  await expect(shiny).toBeChecked();
  const starter = family.getByRole("button", { name: "Salamèche" });
  if (isMobile) await starter.tap();
  else await starter.click();
  await expect(family.locator("[aria-current=true] img")).toHaveAttribute(
    "src",
    "/pokemon/shiny/4.png",
  );
  await expect(flip).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("dialog").getByText("I · Kanto").click();
  await expect(flip).toHaveAttribute("aria-pressed", "false");
  await expect(family.locator("..")).toHaveJSProperty("inert", true);
  await page.keyboard.press("Escape");
  await expect(flip).toBeHidden();
  await expect(grid.nth(9)).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("collection.png") });
  await grid.nth(2).click();
  await flip.click();
  await expect(family).toContainText("#0129");
  await expect(family.locator("img")).toHaveCount(1);
  await page.mouse.click(5, 5);
  await expect(flip).toBeHidden();
});
test("collection themes and reduced motion", async ({ page, isMobile }) => {
  test.skip(!process.env.POKEMON_DEMO || isMobile);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/playground/pokemon-collection");
  for (const ds of ["mehdi", "fun", "frutiger-aero", "liquid-glass"]) {
    for (const mode of ["light", "dark"]) {
      await page.evaluate(
        ([ds, mode]) => {
          localStorage.setItem("portfolio-design-system", ds);
          localStorage.setItem("theme", mode);
          localStorage.setItem("analytics_consent", "denied");
        },
        [ds, mode],
      );
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute(
        "data-design-system",
        ds,
      );
      await expect(page.locator("html")).toHaveClass(new RegExp(mode));
      const first = page.locator("#collection button:has(img)").first();
      await page.locator("[data-collection]").click();
      await page.locator("[data-picker] button").first().click();
      await page.getByRole("button", { name: "Ouvrir le booster" }).click();
      await expect(page.locator("[data-pile]")).toBeVisible();
      await first.click();
      const preview = page.getByRole("dialog");
      await expect(preview).toHaveCSS("border-top-width", "0px");
      await expect(preview).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(preview).toHaveCSS(
        "box-shadow",
        /^(none|.*rgba\(0, 0, 0, 0\).*)$/,
      );
      const flip = page.getByRole("button", { name: "Retourner la carte" });
      await flip.click();
      await expect(flip.locator("..")).toHaveCSS("transform", /matrix3d\(-1/);
      const toggle = preview.getByRole("switch", { name: "Shiny" });
      await toggle.click();
      await expect(toggle).toBeChecked();
      await toggle.click();
      await expect(toggle).not.toBeChecked();
      await expect(flip).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("#collection button img")).toHaveCount(12);
      const colors = await first.evaluate((el) => {
        const style = getComputedStyle(el.firstElementChild!);
        const ctx = document.createElement("canvas").getContext("2d")!;
        function lum(color: string) {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data).map(
            (c) => (c <= 10 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4),
          );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
        }
        return [lum(style.color), lum(style.backgroundColor)];
      });
      expect(Math.max(...colors) / Math.min(...colors)).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  }
});

test("seven distinct opening palettes in both modes with motion reduced", async ({
  page,
}, info) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  const palettes = new Set<string>();
  for (const mode of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: mode });
    await page.goto("/playground/pokemon-collection");
    await page.evaluate((m) => localStorage.setItem("theme", m), mode);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(new RegExp(mode));
    const sample = page.locator("#pokemon-backgrounds");
    await expect(sample.locator("[data-rarity]")).toHaveCount(7);
    for (const [color, motion] of await sample
      .locator("[data-rarity]")
      .evaluateAll((nodes) =>
        nodes.map((el) => [
          getComputedStyle(el).backgroundColor,
          getComputedStyle(el, "::before").animationName,
        ]),
      )) {
      expect(motion).toBe("none");
      palettes.add(color);
    }
    await sample.screenshot({
      path: info.outputPath(mode + ".png"),
      scale: "css",
    });
  }
  expect(palettes.size).toBe(14);
});

test("Goo menu opens and closes without a transaction", async ({ page }) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.addInitScript(() =>
    localStorage.setItem("analytics_consent", "denied"),
  );
  await page.goto("/playground/pokemon-collection#pokemon-goo");
  const menu = page.locator("#pokemon-goo");
  const toggle = menu.getByRole("button", { name: "Marché" });
  await toggle.click();
  const buy = menu.getByRole("button", { name: "Acheter une carte" });
  await expect(buy).toBeVisible();
  await expect(
    menu.getByRole("button", { name: "Vendre aux enchères" }),
  ).toBeVisible();
  await page.waitForTimeout(800);
  await expect(
    menu.getByRole("button", { name: "Vendre mes doublons" }),
  ).toBeVisible();
  await menu.screenshot({
    path: test.info().outputPath("goo.png"),
    scale: "css",
  });
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await buy.click();
  await expect(toggle).toContainText("Acheter une carte");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("motion palettes and static fallback", async ({ page }) => {
  test.skip(!process.env.POKEMON_DEMO);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/playground/pokemon-collection#pokemon-motion");
  const preview = page.locator("#pokemon-motion");
  for (const [index, name] of [
    "heatwave",
    "grainient",
    "aurora",
    "spiral",
  ].entries()) {
    await preview.locator("button").nth(index).click();
    const burst = preview.locator("[data-card-light]");
    await expect(burst).toHaveAttribute("data-card-light", name);
    await expect(burst).toHaveCSS("pointer-events", "none");
    await expect(burst).toHaveCSS("opacity", "1");
    if (name === "spiral")
      await expect(preview.locator("[data-secret]")).toBeVisible();
    expect(
      await burst.evaluate(
        (el) => getComputedStyle(el, "::before").animationDuration,
      ),
    ).toBe(["0.65s", "0.85s", "1.2s", "1s"][index]);
    const layer = preview.locator('[data-motion-effect="' + name + '"]');
    await expect(layer.locator("canvas")).toBeAttached({ timeout: 30000 });
    const area = await layer.evaluate((el) => {
      const rect = el.getBoundingClientRect(),
        parent = el.parentElement!.getBoundingClientRect();
      return {
        top: rect.top - parent.top,
        portion: rect.height / parent.height,
      };
    });
    expect(area.top).toBeCloseTo(0);
    expect(area.portion).toBeLessThan(0.39);
    await layer.locator("canvas").evaluate((canvas) => {
      const rect = canvas.getBoundingClientRect();
      const point = {
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 3,
        pointerType: "touch",
      };
      for (const type of ["pointerdown", "pointermove", "pointerup"])
        window.dispatchEvent(new PointerEvent(type, point));
    });
    expect(
      await layer.evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--motion-peak").trim(),
      ),
    ).toMatch(/^#[a-f0-9]{6}$/i);
  }
  await preview.getByRole("button", { name: "Shiny" }).click();
  await expect(preview.locator("[data-stars] i")).toHaveCount(12);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(preview.locator("[data-card-light]")).toBeHidden();
  await expect(preview.locator("canvas")).toHaveCount(0);
  await expect(preview.locator("[data-motion-effect]")).toBeVisible();
});
