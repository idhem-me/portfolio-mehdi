import { test, expect } from "@playwright/test";
test("collection production domain and account boundary", async ({
  request,
}) => {
  test.skip(!process.env.POKEMON_DOMAIN_TEST);
  const headers = { host: "pokemon.mtmd.fr" };
  const get = (url: string) => request.get(url, { headers, maxRedirects: 0 });
  const home = await get("/");
  expect(home.headers().location).toBe("https://pokemon.mtmd.fr/fr/pokemon");
  for (const locale of ["fr", "en", "de", "it", "es", "ar", "zh"]) {
    const response = await get("/" + locale + "/pokemon");
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("pokemonDemo");
  }
  for (const url of [
    "/dashboard",
    "/jeux/cards",
    "/api/tetris/auth",
    "/fr/jeux/clicker-burger",
  ])
    expect((await get(url)).status()).toBe(404);
  for (const url of ["/pokemon", "/en/pokemon", "/api/pokemon/account/album"])
    expect(
      (
        await request.get(url, {
          headers: { host: "portfolio.mtmd.fr" },
          maxRedirects: 0,
        })
      ).status(),
    ).toBe(404);
  expect(
    (
      await request.post("/api/pokemon/account/album", {
        headers: { ...headers, origin: "https://portfolio.mtmd.fr" },
      })
    ).status(),
  ).toBe(403);
});
