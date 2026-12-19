import { collectionHost, collectionOrigin } from "@/features/pokemon/domain";
import { cardsEnabled } from "@/features/cards/flags";
import { clickerBurgerEnabled } from "@/features/clicker-burger/flags";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { DASHBOARD_COOKIE, isValidDashboardToken } from "@/lib/dashboard-auth";
import { routing } from "@/i18n/routing";

import { tetrisEnabled } from "@/features/tetris/flags";
import { isLocalGamePreview } from "@/lib/game-publication";

const handleI18nRouting = createMiddleware(routing);

function isDashboardAuthPath(pathname: string) {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname.startsWith("/api/analytics")
  );
}

function isLocaleExempt(pathname: string) {
  return pathname.startsWith("/dashboard") || pathname.startsWith("/api");
}

async function handleDashboardAuth(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isLoginPage = pathname === "/dashboard/login";
  const isLoginApi = pathname === "/api/dashboard/login";
  const isLogoutApi = pathname === "/api/dashboard/logout";

  if (isLoginApi || isLogoutApi) {
    return NextResponse.next();
  }

  const token = request.cookies.get(DASHBOARD_COOKIE)?.value;
  const authed = await isValidDashboardToken(token);

  if (isLoginPage) {
    if (authed) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (!authed) {
    if (pathname.startsWith("/api/analytics")) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    const loginUrl = new URL("/dashboard/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const gamePath = pathname
    .replace(/^\/(?:fr|en|zh|ar|es|it|de)(?=\/)/, "")
    .replace(/\/$/, "");
  const collection = request.headers.get("host") === collectionHost;
  // Explicit locale paths keep the collection on its own host across rewrites.
  if (collection && (!gamePath || gamePath === "/pokemon")) {
    const prefix = pathname.split("/")[1];
    const saved = request.cookies.get("NEXT_LOCALE")?.value;
    const locale =
      routing.locales.find((code) => code === prefix) ??
      (gamePath
        ? routing.defaultLocale
        : routing.locales.find((code) => code === saved)) ??
      routing.defaultLocale;
    const canonical = "/" + locale + "/pokemon";
    if (pathname !== canonical)
      return NextResponse.redirect(
        new URL(canonical + request.nextUrl.search, collectionOrigin),
      );
    const headers = new Headers(request.headers);
    headers.set("x-next-intl-locale", locale);
    const response = NextResponse.next({ request: { headers } });
    if (saved !== locale)
      response.cookies.set("NEXT_LOCALE", locale, {
        path: "/",
        sameSite: "lax",
        secure: true,
      });
    return response;
  }
  if (
    (!isLocalGamePreview && !collection && gamePath === "/pokemon") ||
    (collection &&
      gamePath !== "/pokemon" &&
      !pathname.startsWith("/api/pokemon/account/") &&
      !pathname.startsWith("/pokemon/"))
  ) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: { "X-Robots-Tag": "noindex" },
    });
  }

  const hiddenTetris =
    !isLocalGamePreview &&
    !tetrisEnabled &&
    ["/jeux/tetris", "/realisations/tetris"].includes(gamePath);
  const hiddenBurger =
    !isLocalGamePreview &&
    !clickerBurgerEnabled &&
    gamePath === "/jeux/clicker-burger";
  const hiddenCards =
    !isLocalGamePreview &&
    !cardsEnabled &&
    ["/jeux/cards", "/cards", "/boutique"].includes(gamePath);
  if (hiddenTetris || hiddenBurger || hiddenCards) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: { "X-Robots-Tag": "noindex" },
    });
  }

  if (isDashboardAuthPath(pathname)) {
    return handleDashboardAuth(request);
  }

  if (isLocaleExempt(pathname)) {
    return NextResponse.next();
  }

  // A rewrite may re-enter the Node proxy. Do not canonicalize an internal
  // /fr/... rewrite back to its public URL and create a redirect loop.
  const internalLocale = request.headers.get("x-next-intl-locale");
  if (
    internalLocale &&
    routing.locales.some((locale) => locale === internalLocale) &&
    (pathname === `/${internalLocale}` ||
      pathname.startsWith(`/${internalLocale}/`))
  ) {
    return NextResponse.next();
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: ["/((?!_next|_vercel|.*\\..*).*)"],
};
