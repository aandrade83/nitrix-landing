import { expect, test } from "@playwright/test";
import { get, getText, jsonLdNodes, PROD, sitemapUrls, UA, type JsonLdNode } from "../helpers";

// Commercial data that must NOT appear until it is approved and published on the page
const FORBIDDEN_KEYS = ["offers", "price", "priceCurrency", "availability", "review", "aggregateRating", "sameAs", "parentOrganization", "gtin", "gtin13", "sku"];
// WebPage and the subtypes used on the site (About: AboutPage)
const PAGE_TYPES = ["WebPage", "AboutPage"];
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

    // Two distinct organizations (SEO-002): the NitricX brand organization and the legal entity
    expect(byType("Organization").map((n) => n["@id"]).sort(), url).toEqual([`${PROD}/#legal-entity`, `${PROD}/#organization`]);
    expect(byType("WebSite"), url).toHaveLength(1);
    expect(byType("WebSite")[0].publisher, url).toEqual({ "@id": `${PROD}/#organization` });
    const pages = nodes.filter((n) => types(n).some((t) => PAGE_TYPES.includes(t)));
    expect(pages, url).toHaveLength(1);
    expect(pages[0].url, url).toBe(url);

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

// SEO-002: Person, legal entity and brand are separate entities linked by stable @id references
const ID = {
  organization: `${PROD}/#organization`,
  legal: `${PROD}/#legal-entity`,
  brand: `${PROD}/#brand`,
  founder: `${PROD}/#founder`,
};
const PHOTO = `${PROD}/images/about/giovanni-carlo-palumbo-founder-nitricx.png`;

for (const lang of ["en", "es"] as const) {
  test(`founder, legal entity and brand are distinct, linked entities (${lang})`, async () => {
    const { text } = await getText(`/${lang}/about`);
    const nodes = jsonLdNodes(text);
    const byId = (id: string) => nodes.filter((n) => n["@id"] === id);
    for (const id of Object.values(ID)) expect(byId(id), id).toHaveLength(1);

    const org = byId(ID.organization)[0];
    expect(org).toMatchObject({ name: "NitricX", brand: { "@id": ID.brand }, founder: { "@id": ID.founder } });
    // The brand organization is not the legal entity: no legalName, no ownership claim
    expect(org).not.toHaveProperty("legalName");

    const legal = byId(ID.legal)[0];
    expect(legal).toMatchObject({
      "@type": "Organization",
      name: "Palumbo Arosemena Holdings LLC",
      legalName: "Palumbo Arosemena Holdings LLC",
      brand: { "@id": ID.brand },
      founder: { "@id": ID.founder },
    });
    expect(String(legal.description)).toContain("50255598");
    expect(String(legal.description)).toContain("Wyoming");
    // Wyoming is the state of organization, not a place of business: no address or location
    for (const k of ["address", "location", "foundingLocation", "url", "subOrganization", "parentOrganization", "owns"]) {
      expect(legal, `legal entity must not declare ${k}`).not.toHaveProperty(k);
    }

    const person = byId(ID.founder)[0];
    expect(person).toMatchObject({
      "@type": "Person",
      name: "Giovanni Carlo Palumbo",
      jobTitle: lang === "es" ? "Fundador y Director" : "Founder & Principal",
      url: `${PROD}/${lang}/about`,
      image: PHOTO,
      worksFor: { "@id": ID.legal },
    });
    // Pending confirmation (report §9): never published as placeholders
    expect(person).not.toHaveProperty("alternateName");
    expect(person).not.toHaveProperty("sameAs");
    expect(text).not.toMatch(/Palumbo Vargas|linkedin\.com/i);

    const brand = byId(ID.brand)[0];
    expect(brand).toMatchObject({ "@type": "Brand", name: "NitricX", url: `${PROD}/` });

    // About page: AboutPage about the organization, with the founder as its main entity
    const page = nodes.find((n) => n["@id"] === `${PROD}/${lang}/about#webpage`)!;
    expect(page).toMatchObject({
      "@type": "AboutPage",
      about: { "@id": ID.organization },
      mainEntity: { "@id": ID.founder },
      primaryImageOfPage: { "@id": PHOTO },
    });
    expect(page.mentions).toEqual([{ "@id": ID.legal }, { "@id": ID.brand }]);

    // Founder portrait: ImageObject about the Person, with the visible ALT as caption
    const photo = nodes.find((n) => n["@id"] === PHOTO)!;
    expect(photo).toMatchObject({ "@type": "ImageObject", about: { "@id": ID.founder }, width: 1122, height: 1402 });
    expect(photo).not.toHaveProperty("creator");
    const alt = lang === "es" ? "Giovanni Carlo Palumbo — Fundador y Director, NitricX" : "Giovanni Carlo Palumbo — Founder and Principal, NitricX";
    expect(photo.caption).toBe(alt);
  });
}

test("the home page stays focused on the NitricX brand, not on the founder", async () => {
  for (const lang of ["en", "es"]) {
    const { text } = await getText(`/${lang}`);
    const page = jsonLdNodes(text).find((n) => n["@id"] === `${PROD}/${lang}#webpage`)!;
    expect(page["@type"]).toBe("WebPage");
    expect(page.about).toEqual({ "@id": ID.brand });
    expect(page).not.toHaveProperty("mainEntity");
  }
});
