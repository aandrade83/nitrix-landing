import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale, locales, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";
import { goneResponse, isLegacyWixPath } from "@/lib/seo/legacy";
import { knownSegments } from "@/lib/seo/routes";

// Bare domain that must consolidate on the canonical www host
const APEX_HOST = "nitricx.com";
const CANONICAL_HOST = "www.nitricx.com";

// Pick a locale: explicit choice (cookie) first, then the browser's Accept-Language.
function getLocale(request: NextRequest): Locale {
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  if (saved && hasLocale(saved)) return saved;

  const header = request.headers.get("accept-language") ?? "";
  const preferred = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);

  for (const { lang } of preferred) {
    if (hasLocale(lang)) return lang;
  }
  return defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. https://nitricx.com/* → https://www.nitricx.com/* (permanent). Only fires when the
  //    request really arrives for the apex host, so local/preview hosts are unaffected.
  const host = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (host === APEX_HOST) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL_HOST}`);
    return NextResponse.redirect(url, 308);
  }

  const pathnameHasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
  );
  if (pathnameHasLocale) return;

  // 2. Old Wix (corporate consulting) URLs → 410 Gone, no redirect to unrelated content
  if (isLegacyWixPath(pathname)) return goneResponse();

  // 3. Unknown locale-less paths answer 404 directly instead of a redirect that ends in a 404
  const firstSegment = pathname.split("/")[1] ?? "";
  if (!knownSegments.has(firstSegment)) {
    request.nextUrl.pathname = `/${defaultLocale}${pathname}`;
    return NextResponse.rewrite(request.nextUrl);
  }

  // 4. Locale-less page of the current site, e.g. /blog → /es/blog (visitor-dependent → 307)
  const locale = getLocale(request);
  request.nextUrl.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Skip Next internals, API routes and any file with an extension (images, video, favicon…)
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
