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

test("local Pokémon Google callback stays scoped to localhost and rejects foreign writes", async ({
  request,
}) => {
  test.skip(!process.env.POKEMON_LOCAL_AUTH_TEST);
  const root = "http://localhost:3000/api/pokemon/account";
  const login = await request.get(root + "/login", { maxRedirects: 0 });
  expect(login.status()).toBe(303);
  const url = new URL(login.headers().location);
  expect(url.searchParams.get("provider")).toBe("google");
  expect(url.searchParams.get("redirect_to")).toBe(root + "/callback");
  expect(login.headers()["set-cookie"]).toContain("Path=/api/pokemon/account");
  const callback = await request.get(root + "/callback", { maxRedirects: 0 });
  expect(callback.headers().location).toBe(
    "http://localhost:3000/pokemon?auth=error",
  );
  for (const origin of [
    "http://localhost:3001",
    "https://pokemon.mtmd.fr",
    "http://127.0.0.1:3000",
  ]) {
    expect(
      (await request.post(root + "/trade", { headers: { origin } })).status(),
    ).toBe(403);
  }
  expect(
    (
      await request.post(root + "/trade", {
        headers: { origin: "http://localhost:3000" },
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await request.get(root + "/album", {
        headers: { host: "localhost:3001" },
      })
    ).status(),
  ).toBe(404);
});
