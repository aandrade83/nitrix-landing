import { expect, test } from "@playwright/test";
import { get, getText, jsonLdNodes, PROD, sitemapUrls, UA, type JsonLdNode } from "../helpers";

// Commercial data that must NOT appear until it is approved and published on the page
const FORBIDDEN_KEYS = ["offers", "price", "priceCurrency", "availability", "review", "aggregateRating", "sameAs", "parentOrganization", "gtin", "gtin13", "sku"];
// schema.org properties that are not valid on the given type
const INVALID_ON: Record<string, string[]> = { Product: ["inLanguage"] };

const types = (n: JsonLdNode) => [n["@type"]].flat().filter(Boolean) as string[];

function walk(value: unknown, visit: (key: string, v: unknown) => void) {
  if (Array.isArray(value)) value.forEach((v) => walk(v, visit));
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) {
      visit(k, v);
      walk(v, visit);
    }
}

test("every indexable page has a valid, consistent JSON-LD graph", async () => {
  for (const url of await sitemapUrls()) {
    const { text } = await getText(url);
    const nodes = jsonLdNodes(text); // throws on invalid JSON
    const byType = (t: string) => nodes.filter((n) => types(n).includes(t));

    expect(byType("Organization"), url).toHaveLength(1);
    expect(byType("WebSite"), url).toHaveLength(1);
    expect(byType("WebPage"), url).toHaveLength(1);
    expect(byType("Organization")[0]["@id"]).toBe(`${PROD}/#organization`);
    expect(byType("WebPage")[0].url, url).toBe(url);

    // Every node has a type and every @id reference points to a node defined on the page
    // (top-level or nested, e.g. Organization.logo)
    const ids = new Set(nodes.map((n) => n["@id"]).filter(Boolean));
    walk(nodes, (_k, v) => {
      if (v && typeof v === "object" && !Array.isArray(v) && "@id" in v && Object.keys(v).length > 1) ids.add((v as JsonLdNode)["@id"]);
    });
    for (const n of nodes) {
      expect(types(n).length, JSON.stringify(n).slice(0, 80)).toBeGreaterThan(0);
      walk(n, (k, v) => {
        if (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 1 && "@id" in v) {
          expect(ids.has((v as JsonLdNode)["@id"]), `${url}: ${k} → ${(v as JsonLdNode)["@id"]}`).toBe(true);
        }
      });
      for (const t of types(n)) for (const bad of INVALID_ON[t] ?? []) expect(n, `${t}.${bad} on ${url}`).not.toHaveProperty(bad);
    }

    // No unapproved commercial / social data anywhere
    walk(nodes, (k) => expect(FORBIDDEN_KEYS, `${url}: "${k}" must not be published yet`).not.toContain(k));

    // URLs inside the graph are absolute and on the canonical host
    walk(nodes, (k, v) => {
      if (typeof v === "string" && /^(url|contentUrl|image|logo|item)$/.test(k) && v.startsWith("http")) {
        expect(v.startsWith(`${PROD}/`), `${url}: ${k}=${v}`).toBe(true);
      }
    });

    if (url.includes("/blog/")) {
      const post = byType("BlogPosting")[0];
      expect(post, url).toBeTruthy();
      for (const k of ["headline", "datePublished", "image", "author", "publisher"]) expect(post, `${url} BlogPosting.${k}`).toHaveProperty(k);
    }
    for (const p of byType("Product")) {
      expect(p.name, url).toBeTruthy();
      expect(p.brand, url).toEqual({ "@id": `${PROD}/#brand` });
    }
  }
});

test("Organization.logo is the official badge: crawlable PNG, square, at least 112×112 px", async () => {
  const { text } = await getText("/en");
  const org = jsonLdNodes(text).find((n) => types(n).includes("Organization"))!;
  const logo = org.logo as Record<string, unknown>;
  expect(logo).toMatchObject({ "@type": "ImageObject", "@id": `${PROD}/#logo`, url: `${PROD}/images/brand/nitricx-logo.png` });
  expect(logo.width).toBe(logo.height);
  expect(logo.width as number).toBeGreaterThanOrEqual(112);
  const res = await get(logo.url as string, { ua: UA.googlebotImage });
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("image/png");
  const png = Buffer.from(await res.arrayBuffer());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([logo.width, logo.height]); // IHDR size
});

test("the home page video is not marked up as VideoObject (decorative background, not a watch page)", async () => {
  for (const lang of ["en", "es"]) {
    const { text } = await getText(`/${lang}`);
    expect(jsonLdNodes(text).some((n) => types(n).includes("VideoObject"))).toBe(false);
  }
});
