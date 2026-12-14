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
  test(`credentials card and footer link to the USPTO record (${lang})`, async () => {
    const { res, text } = await getText(`/${lang}`);
    expect(res.status).toBe(200);
    expect(text).toContain("NITRICX™");
    expect(text).toContain(status);
    expect(text).toContain(serial);

    const links = [...text.matchAll(/<a [^>]*href="https:\/\/tsdr\.uspto\.gov[^>]*>/g)].map((m) => m[0]);
    // One in Credentials, one in the footer
    expect(links.length).toBeGreaterThanOrEqual(2);
    for (const a of links) {
      expect(attr(a, "href")).toBe(RECORD);
      expect(attr(a, "target")).toBe("_blank");
      expect(attr(a, "rel")).toBe("noopener noreferrer");
    }
  });
}
