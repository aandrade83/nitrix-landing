// Shared helpers for the SEO / release-readiness checks (see tests/README.md).
// Everything here works on the raw server HTML — what a crawler gets without running JS.

/** Canonical origin baked into canonical / hreflang / sitemap URLs */
export const PROD = "https://www.nitricx.com";
/** Server under test: local `next start` by default, or BASE_URL (e.g. production) */
export const BASE = (process.env.BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
export const IS_LOCAL = !process.env.BASE_URL;

export const UA = {
  googlebot: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  googlebotImage: "Googlebot-Image/1.0",
};

/** Production URL → URL on the server under test */
export const local = (url: string) => url.replace(PROD, BASE);

export async function get(path: string, init: RequestInit & { ua?: string } = {}) {
  const url = /^https?:/.test(path) ? local(path) : BASE + path;
  return fetch(url, {
    redirect: "manual",
    ...init,
    headers: { "user-agent": init.ua ?? UA.googlebot, ...(init.headers ?? {}) },
  });
}

export async function getText(path: string, ua?: string) {
  const res = await get(path, { ua });
  return { res, text: await res.text() };
}

export const decode = (s: string | undefined) =>
  s
    ?.replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

export const attr = (tag: string, name: string) =>
  decode((tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i")) ?? [])[1]);

export const locs = (xml: string, tag = "loc") =>
  [...xml.matchAll(new RegExp(`<${tag}>([^<]+)</${tag}>`, "g"))].map((m) => decode(m[1])!);

/** URLs listed in sitemap.xml. Throws if it is missing, so no test can pass on an empty list. */
export async function sitemapUrls(): Promise<string[]> {
  const { res, text } = await getText("/sitemap.xml");
  const urls = locs(text);
  if (res.status !== 200 || urls.length === 0) throw new Error(`sitemap.xml unavailable (HTTP ${res.status}, ${urls.length} URLs)`);
  return urls;
}

/** Head SEO signals of one page, parsed from the server HTML */
export function parseHead(html: string) {
  const head = html.slice(0, html.indexOf("</head>"));
  const metas = [...head.matchAll(/<meta [^>]+>/g)].map((m) => m[0]);
  const links = [...head.matchAll(/<link [^>]+>/g)].map((m) => m[0]);
  const meta = (key: string) =>
    attr(metas.find((t) => attr(t, "name") === key || attr(t, "property") === key) ?? "", "content");
  return {
    lang: (html.match(/<html[^>]*\slang="([^"]+)"/) ?? [])[1],
    title: decode((head.match(/<title>([\s\S]*?)<\/title>/) ?? [])[1]),
    description: meta("description"),
    robots: meta("robots"),
    meta,
    canonical: attr(links.find((l) => attr(l, "rel") === "canonical") ?? "", "href"),
    hreflang: Object.fromEntries(
      links
        .filter((l) => attr(l, "rel") === "alternate" && (attr(l, "hrefLang") || attr(l, "hreflang")))
        .map((l) => [attr(l, "hrefLang") ?? attr(l, "hreflang"), attr(l, "href")])
    ) as Record<string, string>,
    icons: links.filter((l) => /icon/.test(attr(l, "rel") ?? "")).map((l) => ({ rel: attr(l, "rel"), href: attr(l, "href"), sizes: attr(l, "sizes") })),
  };
}

export type JsonLdNode = Record<string, unknown> & { "@type"?: string | string[]; "@id"?: string };

export function jsonLdNodes(html: string): JsonLdNode[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const data = JSON.parse(m[1]);
    return (data["@graph"] ?? [data]) as JsonLdNode[];
  });
}

/** Internal <a href> links in the server HTML (no JS) */
export function internalLinks(html: string): string[] {
  return [...html.matchAll(/<a [^>]*href="([^"]+)"/g)]
    .map((m) => decode(m[1])!)
    .filter((h) => h.startsWith("/") && !h.startsWith("//"))
    .map((h) => h.split("#")[0])
    .filter(Boolean);
}

/** <img> tags in the server HTML */
export function images(html: string) {
  return [...html.matchAll(/<img [^>]*>/g)].map((m) => ({
    src: attr(m[0], "src"),
    srcset: attr(m[0], "srcSet") ?? attr(m[0], "srcset"),
    alt: attr(m[0], "alt"),
  }));
}
