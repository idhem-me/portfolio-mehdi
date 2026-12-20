import { test, expect } from "@playwright/test";
import { ids, setup, installMarket } from "./helpers/pokemon-db.mjs";

test("two players trade variants, auction a last copy and settle the winning bid", async ({
  page,
  context,
}, info) => {
  test.skip(!process.env.POKEMON_TRADE_TEST);
  test.setTimeout(240000);
  const db = await setup({ after: () => {} });
  try {
    await installMarket(db);
    await db.exec("set role service_role");
    await db.query(
      "update pokemon_albums set album=jsonb_set(album,'{counts,-150}','1') where owner_id=$1",
      [ids[0]],
    );
    const bob = await context.newPage();
    async function rpc(fn, args) {
      const params = args.map((_, i) => "$" + (i + 1)).join(",");
      return (
        await db.query("select " + fn + "(" + params + ") as result", args)
      ).rows[0].result;
    }
    const button = (p, name) => p.getByRole("button", { name, exact: true });
    const refresh = async (p) => {
      await p.evaluate(() => window.dispatchEvent(new Event("focus")));
    };
    async function enter(p, index, name) {
      const actor = ids[index];
      let signedIn = true;
      await p.addInitScript(() =>
        localStorage.setItem("analytics_consent", "denied"),
      );
      await p.route("**/api/pokemon/account/*", async (route) => {
        if (route.request().url().endsWith("/logout")) {
          signedIn = false;
          return route.fulfill({ json: { ok: true } });
        }
        if (!signedIn) {
          expect(route.request().url().endsWith("/album")).toBe(true);
          return route.fulfill({ json: { user: null } });
        }
        if (route.request().url().endsWith("/album")) {
          const { album, revision } = await rpc("pokemon_inbox", [actor]);
          return route.fulfill({
            json: {
              user: { id: actor },
              album,
              revision,
              managed: true,
              trades: true,
            },
          });
        }
        const {
          op,
          avatar,
          amount,
          owner,
          ref = null,
          value = null,
          card = null,
          ack = null,
          revision,
        } = route.request().postDataJSON();
        expect(owner).toBe(actor);
        if (["market", "bid", "sell"].includes(op)) {
          const ok =
            op === "market" ||
            (op === "bid"
              ? await rpc("pokemon_bid", [actor, revision, ref, amount])
              : await rpc("pokemon_list_card", [
                  actor,
                  revision,
                  card,
                  amount,
                  ack,
                ]));
          return route.fulfill({
            json: { ...(await rpc("pokemon_market", [actor])), ok },
          });
        }
        const ok =
          op === "profile"
            ? await rpc("pokemon_save_profile", [
                actor,
                revision,
                value,
                avatar,
              ])
            : op === "inbox"
              ? true
              : op === "confirm"
                ? await rpc("pokemon_confirm", [actor, ref, ack, revision])
                : ["offer", "answer", "cancel", "decline"].includes(op)
                  ? await rpc("pokemon_propose", [
                      actor,
                      op,
                      ref,
                      card,
                      ack,
                      revision,
                    ])
                  : await rpc("pokemon_friend", [actor, op, ref, value]);
        return route.fulfill({
          json: { ...(await rpc("pokemon_inbox", [actor])), ok },
        });
      });
      await p.goto("/pokemon");
      const menu = p.locator("main header button[aria-expanded]");
      await menu.click();
      await button(p, "Mon profil").click();
      if (index === 0) {
        await p.getByLabel(/Pseudo public/).fill("alex@example.org");
        await expect(button(p, "Enregistrer")).toBeDisabled();
        await p.getByLabel(/Pseudo public/).fill("Alexis");
        await button(p, "Choisir une carte").click();
        await button(p.getByRole("dialog"), "Bulbizarre").click();
        await button(p, "Enregistrer").click();
        await expect(p.locator("header [data-avatar='1']")).toBeVisible();
        await button(p, "Retirer l’avatar").click();
        await button(p, "Enregistrer").click();
        await expect(p.locator("header [data-avatar=neutral]")).toBeVisible();
        await button(p, "Choisir une carte").click();
        await p
          .getByRole("dialog")
          .getByRole("button", { name: /Mewtwo.*Shiny/ })
          .click();
        await p.getByLabel(/Pseudo public/).fill(name);
        await button(p, "Enregistrer").click();
        await expect(p.locator("header [data-avatar='-150']")).toBeVisible();
        await p.screenshot({
          path: info.outputPath("profile.png"),
          scale: "css",
        });
        await menu.click();
        await button(p, "Se déconnecter").click();
        await expect(p.locator("main header [data-avatar]")).toHaveCount(0, {
          timeout: 30000,
        });
        await menu.click();
        await expect(button(p, "Se connecter")).toBeVisible();
        await expect(p.locator("#profile")).toHaveCount(0);
        await expect(button(p, "Mon profil")).toHaveCount(0);
        signedIn = true;
        await p.goto("/pokemon");
        await menu.click();
        await button(p, "Mon profil").click();
        await expect(p.getByLabel(/Pseudo public/)).toHaveValue(name, {
          timeout: 30000,
        });
        await expect(p.locator("header [data-avatar='-150']")).toBeVisible();
        await p.locator("main nav button").nth(2).click();
      } else {
        await p.locator("main nav button").nth(2).click();
        await p.getByLabel(/Pseudo public/).fill(name);
        await button(p, "Créer mon code ami").click();
      }
      await expect(button(p, "Copier le code")).toBeVisible();
    }
    await enter(page, 0, "Alex");
    await enter(bob, 1, "Sam");
    const code = (await rpc("pokemon_inbox", [ids[1]])).profile.code;
    await page.getByLabel("Code de ton ami").fill(code);
    await button(page, "Inviter").click();
    await expect(page.getByText("Invitation envoyée")).toBeVisible();
    await refresh(bob);
    await expect(bob.locator("#trade [data-avatar='-150']")).toBeVisible();
    await expect(bob.locator("#trade")).toContainText("Alex");
    await button(bob, "Accepter").click();
    await expect(button(bob, "Proposer une carte")).toBeVisible();
    await refresh(page);
    await button(page, "Proposer une carte").click();
    await page.getByRole("button", { name: /Mewtwo.*Shiny/ }).click();
    await expect(page.getByRole("alert")).toContainText(
      "disparaîtra de ta collection",
    );
    await expect(button(page, "Envoyer la proposition")).toBeDisabled();
    await page.getByRole("checkbox").check();
    await button(page, "Envoyer la proposition").click();
    await expect(page.getByText("En attente de ton ami")).toBeVisible();
    await refresh(bob);
    await bob.getByRole("button", { name: /Offres/ }).click();
    await button(bob, "Choisir en retour").click();
    await expect(
      bob
        .getByRole("dialog")
        .getByRole("button", { name: /Bulbizarre|Salamèche/ }),
    ).toHaveCount(0);
    await expect(
      bob.getByRole("dialog").getByRole("button", { name: /Pikachu/ }),
    ).toHaveCount(1);
    await bob.getByRole("button", { name: /Pikachu.*Shiny/i }).click();
    await expect(bob.getByRole("alert")).toContainText("l’autre version");
    await bob.getByRole("checkbox").check();
    await button(bob, "Accepter ces deux cartes").click();
    await expect(bob.getByText("En attente de ton ami")).toBeVisible();
    await refresh(page);
    await button(page, "Confirmer l’échange").click();
    const dialog = page.getByRole("dialog");
    await expect(button(dialog, "Confirmer l’échange")).toBeDisabled();
    await dialog.getByRole("checkbox").check();
    await expect(button(dialog, "Confirmer l’échange")).toBeEnabled();
    await page.screenshot({
      path: info.outputPath("confirmation.png"),
      scale: "css",
      animations: "disabled",
    });
    await button(dialog, "Confirmer l’échange").click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator("header [data-avatar=neutral]")).toBeVisible();
    await button(page, "Historique").click();
    await expect(page.getByText("Échange effectué")).toBeVisible();
    expect((await rpc("pokemon_inbox", [ids[0]])).album.counts).toEqual({
      4: 2,
      25: 1,
      "-25": 2,
      1: 1,
    });
    expect((await rpc("pokemon_inbox", [ids[1]])).album.counts).toEqual({
      1: 1,
      "-150": 1,
      4: 2,
      25: 1,
    });
    await button(page, "Contacts").click();
    await button(page, "Proposer une carte").click();
    await page.getByRole("button", { name: /Salamèche/ }).click();
    await button(page, "Envoyer la proposition").click();
    await expect(page.getByText("En attente de ton ami")).toBeVisible();
    await refresh(bob);
    await button(bob, "Choisir en retour").click();
    const eligible = bob.getByRole("dialog");
    await expect(
      eligible.getByRole("button", { name: /Bulbizarre/ }),
    ).toBeVisible();
    await expect(
      eligible.getByRole("button", { name: /Salamèche|Pikachu|Mewtwo/ }),
    ).toHaveCount(0);
    await eligible.press("Escape");
    await page.locator("main nav button").nth(1).click();
    await button(page, "Marché").click();
    await button(page, "Vendre une carte").click();
    const sale = page.getByRole("dialog");
    await sale.getByRole("button", { name: /Bulbizarre/ }).click();
    await sale.getByRole("spinbutton").fill("25");
    await expect(button(sale, "Mettre en vente")).toBeDisabled();
    await sale.getByRole("checkbox").check();
    await button(sale, "Mettre en vente").click();
    await expect(page.getByText("En vente", { exact: true })).toBeVisible();
    await button(bob, "Marché").click();
    await expect(bob.locator("[data-lot]")).toContainText("Alex");
    await expect(bob.locator("[data-lot] [data-avatar=neutral]")).toBeVisible();
    await bob.locator("[data-lot] button").click();
    await expect(bob.getByRole("dialog")).toContainText("475 PokéCoins");
    await button(bob, "Enchérir · 25 PokéCoins").click();
    await expect(bob.getByText("En tête", { exact: true })).toBeVisible();
    await bob.screenshot({ path: info.outputPath("market.png"), scale: "css" });
    await db.exec(
      "reset role; update pokemon_auctions set expires=now()-interval '1 second';select pokemon_settle();set role service_role",
    );
    await button(bob, "Mes enchères").click();
    await refresh(bob);
    await expect(bob.getByText("Remportée")).toBeVisible();
    await refresh(page);
    await expect(page.getByText("Vendue")).toBeVisible();
    await expect(
      page
        .getByText("525 PokéCoins", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
  } finally {
    await db.close();
  }
});
