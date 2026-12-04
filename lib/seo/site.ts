import { defaultLocale, locales, type Locale } from "@/lib/i18n/config";

// Canonical origin. www + https is the variant every redirect already converges on
// (http://www → https://www) and the one historically indexed by Google.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.nitricx.com").replace(/\/$/, "");

export const BRAND = {
  name: "NitricX",
  // Spellings people actually type; also used to disambiguate the entity
  alternateNames: ["Nitricx", "Nitric X", "NITRIC X"],
} as const;

export const OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
} as const;

export const ogLocale: Record<Locale, string> = { en: "en_US", es: "es_ES" };

// Locale-less path ("/", "/blog") → localized path ("/en", "/en/blog")
export function localizedPath(lang: Locale, path: string): string {
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
}

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

// hreflang map for a locale-less path, including x-default → default locale.
// Every localized page references every other one (reciprocal) and itself.
export function hreflangMap(path: string, absolute = false): Record<string, string> {
  const wrap = (p: string) => (absolute ? absoluteUrl(p) : p);
  return {
    ...Object.fromEntries(locales.map((l) => [l, wrap(localizedPath(l, path))])),
    "x-default": wrap(localizedPath(defaultLocale, path)),
  };
}
