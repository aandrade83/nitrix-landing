import { expect, test } from "@playwright/test";
import { PROD, attr, decode, get, getText, sitemapUrls } from "../helpers";

// TM-001: NITRICX is a U.S. trademark APPLICATION (Serial No. 50255598, legal status pending),
// not a registration. Source of truth: lib/trademark.ts.
// TM-002 (founder request): public texts use ™ and say the application was filed, without
// stressing that it is pending; Credentials keeps the serial number and the USPTO record link.
const SERIAL = "50255598";
const RECORD = `https://tsdr.uspto.gov/#caseNumber=${SERIAL}&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch`;
// Claims that must not appear until the USPTO issues a registration. Case-sensitive on purpose:
// "S7® is a registered trademark of VDF FutureCeuticals" (third-party mark) is legitimate.
const FORBIDDEN =
  /99382778|NitricX®|NITRICX®|NITRIC X®|Registered Trademark|Trademark Registered|Marca Registrada|USPTO-registered|registered before the United States Patent|License №|Licencia №|U\.S\. Reg\. No|Registration No\.|federally registered|registro federal|registered trademark of Palumbo|marca registrada de Palumbo|NITRICX™? (?:is|es) (?:a |una )?(?:registered|marca registrada)/;

// Sitemap URLs plus the noindex pages: Investors and the Documents center (EN/ES)
const NOINDEX_PAGES = ["/en/investors", "/es/investors", "/en/documents", "/es/documents"].map((p) => PROD + p);
const ALL_PAGES = async () => [...new Set([...(await sitemapUrls()), ...NOINDEX_PAGES])];

test("no page claims NITRICX is registered or cites the previous application", async () => {
  for (const url of await ALL_PAGES()) {
    const { text } = await getText(url);
    expect(text.match(FORBIDDEN)?.[0], url).toBeUndefined();
  }
});

for (const [lang, status, serial] of [
  ["en", "U.S. Trademark Application", `U.S. Application Serial No. ${SERIAL}`],
  ["es", "Solicitud de registro de marca en EE. UU.", `Solicitud de EE. UU. N.º ${SERIAL}`],
] as const) {
  test(`credentials card shows the application, serial and USPTO record link (${lang})`, async () => {
    const { res, text } = await getText(`/${lang}`);
    expect(res.status).toBe(200);
    expect(text).toContain("NITRICX™");
    expect(text).toContain(status);
    expect(text).toContain(serial);

    const links = [...text.matchAll(/<a [^>]*href="https:\/\/tsdr\.uspto\.gov[^>]*>/g)].map((m) => m[0]);
    // Credentials keeps the link to the official record (SEO-002 removed the footer one)
    expect(links.length).toBeGreaterThanOrEqual(1);
    for (const a of links) {
      expect(attr(a, "href")).toBe(RECORD);
      expect(attr(a, "target")).toBe("_blank");
      expect(attr(a, "rel")).toBe("noopener noreferrer");
    }
  });
}

// SEO-002: simplified footer notice, on every page in both languages. It states ownership with
// ™ only; the application and serial number stay in Credentials. FORBIDDEN above still
// blocks any ® or "registered" claim for NITRICX.
const FOOTER = {
  en: "NITRICX™ is a trademark of Palumbo Arosemena Holdings LLC.",
  es: "NITRICX™ es una marca comercial de Palumbo Arosemena Holdings LLC.",
} as const;

test("every page shows the simplified trademark notice in the footer", async () => {
  for (const url of await ALL_PAGES()) {
    const lang = new URL(url).pathname.split("/")[1] as "en" | "es";
    const { text } = await getText(url);
    const footer = text.slice(text.lastIndexOf("<footer"), text.lastIndexOf("</footer>"));
    expect(footer, url).toContain(FOOTER[lang]);
    expect(footer, url).not.toMatch(/®|registered|registrada|tsdr\.uspto\.gov/i);
  }
});

// SEO-002 (trademark review): NITRICX™ is the commercial form of the mark. Prominent mentions
// (home title and the first mention in each page introduction) use it; running copy, URLs,
// identifiers and structured data keep the plain name. The mixed-case "NitricX™" is retired.
const PROMINENT: Record<string, RegExp> = {
  "/en": /<title>NITRICX™ — /,
  "/es": /<title>NITRICX™ — /,
  "/en/performance": /NITRICX™ works at the cellular level/,
  "/es/performance": /NITRICX™ actúa a nivel celular/,
  "/en/ingredients": /NITRICX™ contains 13/,
  "/es/ingredients": /NITRICX™ contiene 13/,
  "/en/about": /NITRICX™ is not just a product/,
  "/es/about": /NITRICX™ no es solo un producto/,
  "/en/blog": /research behind NITRICX™\./,
  "/es/blog": /investigación detrás de NITRICX™\./,
  "/en/investors": /NITRICX™ enters a \$24 billion/,
  "/es/investors": /NITRICX™ entra a un mercado/,
};

test("prominent brand mentions use NITRICX™, never the mixed-case form with a symbol", async () => {
  for (const [path, expected] of Object.entries(PROMINENT)) {
    const { text } = await getText(path);
    expect(text, path).toMatch(expected);
  }
  for (const url of await ALL_PAGES()) {
    const { text } = await getText(url);
    expect(text.match(/NitricX™|Nitricx™|NITRIC X™/)?.[0], url).toBeUndefined();
  }
});

// TM-002: commercial copy about NITRICX does not stress that the application is pending. The real
// legal status stays in lib/trademark.ts (TRADEMARK.status) and the public USPTO record; the site
// says "U.S. trademark application" / "filed with the USPTO". Investors (noindex) is checked too.
const PENDING = /\bpending\b|awaiting examination|en trámite|pendiente de registro|solicitud pendiente/i;

test("no page stresses that the NITRICX trademark application is pending", async () => {
  for (const url of await ALL_PAGES()) {
    const { text } = await getText(url);
    expect(text.match(PENDING)?.[0], url).toBeUndefined();
  }
});

// Exact public texts per page and language (TM-002 report, section 3)
const TEXTS: Record<string, string[]> = {
  "/en": [
    "U.S. trademark application filed.",
    "NITRICX™ is a trademark of Palumbo Arosemena Holdings LLC. S7® is a registered trademark of VDF FutureCeuticals, Inc. Production and distribution managed in partnership with Power Brands Beverage Specialists (Van Nuys, CA) and formulation services by Pro-Liquitech / Flavorman (Louisville, KY).",
  ],
  "/es": [
    "Solicitud de marca presentada en EE. UU.",
    "NITRICX™ es una marca comercial de Palumbo Arosemena Holdings LLC. S7® es una marca registrada de VDF FutureCeuticals, Inc.",
  ],
  "/en/ingredients": [
    `U.S. trademark application filed with the USPTO (Serial No. ${SERIAL}).`,
    "S7® is a registered trademark of VDF FutureCeuticals, Inc.",
  ],
  "/es/ingredients": [
    `Solicitud de registro de marca presentada ante la USPTO (N.º ${SERIAL}).`,
    "S7® es una marca registrada de VDF FutureCeuticals, Inc.",
  ],
  "/en/investors": [
    "a U.S. trademark application filed with the USPTO, and a full retail distribution pipeline",
    "U.S. Trademark Application",
    `USPTO trademark application No. ${SERIAL}`,
    "U.S. trademark application filed, industry partnerships",
    "Bluava®",
    "S7®",
  ],
  "/es/investors": [
    "una solicitud de registro de marca presentada ante la USPTO y una red completa",
    "Solicitud de Marca en EE. UU.",
    `Solicitud de marca USPTO N.º ${SERIAL}`,
    "Solicitud de marca presentada en EE. UU., alianzas",
    "Bluava®",
    "S7®",
  ],
};

test("trademark texts are neutral and third-party marks stay intact", async () => {
  for (const [path, expected] of Object.entries(TEXTS)) {
    const { res, text } = await getText(path);
    expect(res.status, path).toBe(200);
    const html = decode(text)!;
    for (const t of expected) expect(html, `${path}: ${t}`).toContain(t);
  }
});

// CTO decision (TM-002): the trademark milestone is not listed in the roadmap (it was dated 2025
// and later sat in a "Planned" phase although already done). The application is documented in
// the hero, the comparison table and Credentials. Phase states and dates are unchanged.
test("the investors roadmap does not list the trademark application", async () => {
  for (const [path, start, end] of [
    ["/en/investors", "From launch", "IPO readiness preparation"],
    ["/es/investors", "Del lanzamiento", "Preparación para salida a bolsa (IPO)"],
  ] as const) {
    const html = decode((await getText(path)).text)!;
    const a = html.indexOf(start);
    const b = html.indexOf(end, a);
    expect(a, path).toBeGreaterThan(-1);
    expect(b, path).toBeGreaterThan(a);
    const roadmap = html.slice(a, b);
    expect(roadmap, path).not.toMatch(/trademark|USPTO|Solicitud de marca|registro de marca/i);
    for (const p of path.startsWith("/en") ? ["2025 — Completed", "Q1–Q2 2026", "Q3–Q4 2026", "2027+"] : ["2025 — Completada", "T1–T2 2026", "T3–T4 2026", "2027+"])
      expect(roadmap, `${path}: ${p}`).toContain(p);
  }
});

// TM-002 / ASSET-001: obsolete files that showed NitricX® (or the previous application 99382778
// and its CBD goods description) were removed from public/. They must not be served or referenced.
const REMOVED = [
  "/images/tree_cans.png",
  "/video_old.mp4",
  "/images/IMG_0541-1_JPG.jpg",
  "/images/IMG_4552-2_JPG.jpg",
  "/images/Screenshot%202026-04-22%20at%203_30_01%E2%80%AFPM.png",
];

test("retired graphic assets are neither served nor referenced", async () => {
  for (const path of REMOVED) {
    const res = await get(path);
    expect(res.status, path).toBe(404);
    expect(res.headers.get("content-type") ?? "", path).not.toMatch(/^(image|video)\//);
  }
  const names = /tree_cans|video_old|IMG_0541|IMG_4552|3_30_01/;
  const sources = [...(await ALL_PAGES()), `${PROD}/sitemap.xml`, `${PROD}/image-sitemap.xml`, `${PROD}/robots.txt`];
  for (const url of sources) {
    const { text } = await getText(url);
    expect(text.match(names)?.[0], url).toBeUndefined();
  }
});
