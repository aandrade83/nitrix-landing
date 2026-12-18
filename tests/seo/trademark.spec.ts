import { expect, test } from "@playwright/test";
import { attr, getText, sitemapUrls } from "../helpers";

// TM-001: NITRICX is a pending U.S. trademark APPLICATION (Serial No. 50255598),
// not a registration. Source of truth: lib/trademark.ts.
const SERIAL = "50255598";
const RECORD = `https://tsdr.uspto.gov/#caseNumber=${SERIAL}&caseSearchType=US_APPLICATION&caseType=DEFAULT&searchType=statusSearch`;
// Claims that must not appear until the USPTO issues a registration. Case-sensitive on purpose:
// "S7® is a registered trademark of VDF FutureCeuticals" (third-party mark) is legitimate.
const FORBIDDEN =
  /99382778|NitricX®|NITRICX®|NITRIC X®|Registered Trademark|Trademark Registered|Marca Registrada|USPTO-registered|registered before the United States Patent|License №|Licencia №/;

test("no page claims NITRICX is registered or cites the previous application", async () => {
  for (const url of await sitemapUrls()) {
    const { text } = await getText(url);
    expect(text.match(FORBIDDEN)?.[0], url).toBeUndefined();
  }
});

for (const [lang, status, serial] of [
  ["en", "Trademark Application Pending", `U.S. Application Serial No. ${SERIAL}`],
  ["es", "Solicitud de registro de marca en trámite", `Solicitud de EE. UU. N.º ${SERIAL}`],
] as const) {
  test(`credentials card shows the pending status and links to the USPTO record (${lang})`, async () => {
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
// ™ only; the pending status and serial number stay in Credentials. FORBIDDEN above still
// blocks any ® or "registered" claim for NITRICX.
const FOOTER = {
  en: "NITRICX™ is a trademark of Palumbo Arosemena Holdings LLC.",
  es: "NITRICX™ es una marca comercial de Palumbo Arosemena Holdings LLC.",
} as const;

test("every page shows the simplified trademark notice in the footer", async () => {
  const urls = [...(await sitemapUrls()), "https://www.nitricx.com/en/investors", "https://www.nitricx.com/es/investors"];
  for (const url of urls) {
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
  for (const url of await sitemapUrls()) {
    const { text } = await getText(url);
    expect(text.match(/NitricX™|Nitricx™|NITRIC X™/)?.[0], url).toBeUndefined();
  }
});
