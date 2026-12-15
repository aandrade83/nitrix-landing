import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { expect, test } from "@playwright/test";
import { attr, get, getText, IS_LOCAL, jsonLdNodes, parseHead, PROD, sitemapUrls } from "../helpers";
import {
  categoryAnchor,
  DOCUMENTS_CENTER,
  hasPublicResources,
  isDocumentsPageIndexable,
  publicResources,
  resourceIndexing,
  showDocumentsInNavigation,
  unpublishedResources,
} from "@/lib/documents";

// DOC-001 — Documents & Resources center. Source of truth: lib/documents.ts.
// Expectations follow the catalog: with published resources (the PPM) the PDF checks run on
// the real file; with none, the page shows its empty state and those checks are skipped.

const LANGS = ["en", "es"] as const;
const TEXT = {
  en: {
    title: "Documents & Resources | NitricX",
    h1: "Documents &",
    eyebrow: "Resource Center",
    description: "Explore our corporate documentation and investor resources.",
    nav: "Documents",
    empty: "Additional documents will be available here.",
    investorsCta: "View Investor Documents",
    available: "Document available in English.",
  },
  es: {
    title: "Documentos y Recursos | NitricX",
    h1: "Documentos y",
    eyebrow: "Centro de Recursos",
    description: "Consulta nuestra documentación corporativa y recursos para inversionistas.",
    nav: "Documentos",
    empty: "Próximamente habrá documentación adicional disponible en esta sección.",
    investorsCta: "Consultar documentos para inversionistas",
    available: "Documento disponible en inglés.",
  },
};

// SHA-256 of the source PDF "NitricX - PPM  Agreement.pdf" (54 pages, 11,608,596 bytes). The
// published copy must be byte-identical to it: the document is never edited or recompressed.
const PPM_SOURCE_SHA256 = "a5e17bf9f77a56c9917aa956b11735a7d9e1f7ddcdbc6dcadbe926603196376a";

// Public copy of the new section must not make investment, return or certification claims
const CLAIMS =
  /guaranteed|guarantee|garantizad|garantía|return on investment|rentabilidad|retorno de inversi|ROI\b|dividend|FDA[- ]approved|government[- ]certified|certificad[oa] por el gobierno|Palumbo Corporate/i;
// Same trademark guard as tests/seo/trademark.spec.ts (TM-001)
const TRADEMARK_REGRESSIONS =
  /99382778|NitricX®|NITRICX®|NITRIC X®|Registered Trademark|Trademark Registered|Marca Registrada|USPTO-registered|License №|Licencia №/;

const pdfs = () => publicResources().filter((r) => r.resourceType === "pdf");
const visibleText = (html: string) =>
  html
    .slice(html.indexOf("<body"))
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ");

test("no test fixture or placeholder document anywhere on the site", async () => {
  for (const path of ["/en/documents", "/es/documents"]) {
    const { text } = await getText(path);
    expect(text, path).not.toMatch(/test[- ]fixture|Sample Document|Documento de Ejemplo|placeholder/i);
  }
  for (const file of ["/documents/test-fixture/nitricx-sample-document.pdf", "/images/documents/test-fixture/nitricx-sample-document-cover.webp"]) {
    expect((await get(file, { method: "HEAD" })).status, file).toBe(404);
  }
});

test("the PPM is published from the approved source file", async () => {
  const ppm = publicResources().find((r) => r.id === "nitricx-ppm-agreement");
  expect(ppm, "nitricx-ppm-agreement is published").toBeDefined();
  expect(ppm!.sha256).toBe(PPM_SOURCE_SHA256);
  expect(ppm!.pageCount).toBe(54);
  expect(ppm!.fileSize).toBe(11_608_596);
  expect(ppm!.downloadFileName).toBe("nitricx-prospectus-investment-agreement.pdf");
  expect(ppm!.issuer).toBe("Palumbo Arosemena Holdings LLC");
  expect(ppm!.category).toBe("investor");
  expect(ppm!.language).toBe("en");
});

for (const lang of LANGS) {
  test(`/${lang}/documents: 200, localized title/H1/description, canonical, hreflang, robots`, async () => {
    const t = TEXT[lang];
    const url = `${PROD}/${lang}/documents`;
    const { res, text } = await getText(url);
    expect(res.status).toBe(200);
    const h = parseHead(text);
    expect(h.lang).toBe(lang);
    expect(h.title).toBe(t.title);
    expect(h.description).toContain(t.description);
    expect(h.canonical).toBe(url);
    expect(h.hreflang).toEqual({ en: `${PROD}/en/documents`, es: `${PROD}/es/documents`, "x-default": `${PROD}/en/documents` });
    expect(h.meta("og:url")).toBe(url);
    expect(h.meta("og:title")).toBe(t.title);
    expect(h.meta("og:locale")).toBe(lang === "es" ? "es_ES" : "en_US");
    // Decided policy: "noindex, follow" (out of search, links still followed), also with documents
    if (isDocumentsPageIndexable()) expect(h.robots ?? "").not.toMatch(/noindex/);
    else expect(h.robots).toBe("noindex, follow");

    expect((text.match(/<h1[\s>]/g) ?? []).length).toBe(1);
    const body = visibleText(text);
    expect(body).toContain(t.h1);
    expect(body).toContain(t.eyebrow);
    if (publicResources().length === 0) expect(body).toContain(t.empty);
    else {
      expect(body).not.toContain(t.empty);
      if (pdfs().some((r) => r.language === "en")) expect(body).toContain(t.available);
    }
  });
}

test("/documents (no language) redirects to the visitor's language like every other page", async () => {
  const es = await get("/documents", { headers: { "accept-language": "es-ES,es;q=0.9" } });
  expect(es.status).toBe(307);
  expect(new URL(es.headers.get("location")!, PROD).pathname).toBe("/es/documents");

  const cookie = await get("/documents", { headers: { "accept-language": "es", cookie: "NEXT_LOCALE=en" } });
  expect(new URL(cookie.headers.get("location")!, PROD).pathname).toBe("/en/documents");
});

test("indexing policy: Documents stays out of search even with published documents", async () => {
  // Business decision (DOC-001 report): investor-oriented content, not in Google.
  expect(DOCUMENTS_CENTER.pageIndexing).toBe("noindex");
  expect(isDocumentsPageIndexable()).toBe(false);
  expect(resourceIndexing({ category: "investor" } as Parameters<typeof resourceIndexing>[0])).toBe("noindex");
  // noindex only works if crawlers may fetch the page and the files: robots.txt must not block them
  const { text } = await getText("/robots.txt");
  expect(text).not.toMatch(/^\s*Disallow:\s*\/(?:en\/|es\/)?documents/im);
  expect(text).not.toMatch(/^\s*Disallow:\s*\/\s*$/im);
});

test("every response under /documents/ and /images/documents/ carries X-Robots-Tag: noindex", async () => {
  // Also for files that do not exist (the catch-all rule in next.config.ts covers any file there)
  for (const path of ["/documents/any-file.pdf", "/images/documents/any-cover.webp"]) {
    expect((await get(path, { method: "HEAD" })).headers.get("x-robots-tag"), path).toBe("noindex");
  }
  for (const r of publicResources()) {
    for (const path of [r.filePath, r.thumbnail?.src].filter(Boolean) as string[]) {
      const res = await get(path, { method: "HEAD" });
      expect(res.status, path).toBe(200);
      expect(res.headers.get("x-robots-tag"), path).toBe(resourceIndexing(r) === "index" ? "all" : "noindex");
    }
  }
});

test("sitemap lists Documents only if its policy allows indexing; never in the image sitemap", async () => {
  const urls = await sitemapUrls();
  for (const lang of LANGS) expect(urls.includes(`${PROD}/${lang}/documents`)).toBe(isDocumentsPageIndexable());
  const { text } = await getText("/image-sitemap.xml");
  expect(text).not.toContain("/documents");
});

test("unpublished resources never reach the site: no mention, no file, no cover, not in any JS chunk", async () => {
  const pending = unpublishedResources();

  const needles = pending.flatMap((r) => [r.id, r.title.en, r.title.es, r.filePath, r.thumbnail?.src].filter(Boolean) as string[]);
  const pages = ["/en/documents", "/es/documents", "/en/investors", "/es/investors", "/en", "/es"];
  const scripts = new Set<string>();
  for (const path of pages) {
    const { text } = await getText(path);
    for (const needle of needles) expect(text.includes(needle), `${path} mentions "${needle}"`).toBe(false);
    for (const m of text.matchAll(/<script[^>]+src="([^"]+)"/g)) scripts.add(m[1]);
  }
  expect(scripts.size).toBeGreaterThan(0);
  for (const src of scripts) {
    const js = await (await get(src)).text();
    for (const needle of needles) expect(js.includes(needle), `${src} contains "${needle}"`).toBe(false);
  }

  for (const r of pending) {
    for (const file of [r.filePath, r.thumbnail?.src].filter(Boolean) as string[]) {
      expect((await get(file)).status, file).toBe(404);
    }
  }
});

test("public/ holds only published document files, byte-identical to the approved ones (local build only)", async () => {
  test.skip(!IS_LOCAL, "file-system check: runs against the local build; the Docker image is checked in the DOC-001 report");
  const root = process.cwd();
  const walk = (dir: string): string[] =>
    existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])) : [];

  const allowed = new Set(publicResources().flatMap((r) => [r.filePath, r.thumbnail?.src].filter(Boolean)));
  const publicFiles = walk(join(root, "public"));
  for (const file of publicFiles) {
    const served = "/" + relative(join(root, "public"), file).split(sep).join("/");
    if (/\.pdf$/i.test(file)) expect(allowed.has(served), `${served} is not a published resource`).toBe(true);
    if (served.startsWith("/documents/") || served.startsWith("/images/documents/")) {
      expect(allowed.has(served), `${served} is not a published resource`).toBe(true);
    }
  }

  for (const r of publicResources().filter((r) => r.sha256 && r.filePath)) {
    const onDisk = createHash("sha256").update(readFileSync(join(root, "public", r.filePath!))).digest("hex");
    expect(onDisk, r.filePath).toBe(r.sha256);
  }

  const needles = unpublishedResources().flatMap((r) => [r.id, r.title.en, r.title.es]);
  for (const file of walk(join(root, ".next", "static")).filter((f) => /\.(js|html|json)$/.test(f))) {
    const content = readFileSync(file, "utf8");
    for (const needle of needles) expect(content.includes(needle), `${file} contains "${needle}"`).toBe(false);
  }
});

test("published PDFs are served inline as application/pdf, complete and byte-identical", async () => {
  test.skip(pdfs().length === 0, "no published PDF in this build");
  for (const r of pdfs()) {
    const res = await get(r.filePath!, { method: "HEAD" });
    expect(res.status, r.filePath).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^application\/pdf/);
    expect(Number(res.headers.get("content-length"))).toBe(r.fileSize);
    // Not forced to download: browsers with a PDF viewer can display it
    expect(res.headers.get("content-disposition") ?? "").not.toMatch(/attachment/);
    // Investor documents stay out of search results
    expect(res.headers.get("x-robots-tag")).toBe(resourceIndexing(r) === "index" ? "all" : "noindex");
    // The bytes served are exactly the approved file
    if (r.sha256) {
      const body = Buffer.from(await (await get(r.filePath!)).arrayBuffer());
      expect(createHash("sha256").update(body).digest("hex"), r.filePath).toBe(r.sha256);
    }
  }
});

for (const lang of LANGS) {
  test(`/${lang}/documents: View and Download links are distinct, no PDF is embedded or prefetched`, async () => {
    const { text } = await getText(`/${lang}/documents`);
    expect(text).not.toMatch(/<(iframe|embed|object)[\s>]/);
    expect(text).not.toMatch(/<link[^>]+href="[^"]+\.pdf"/);
    if (pdfs().length === 0) expect(text).not.toMatch(/\.pdf"/);

    for (const r of pdfs()) {
      const anchors = [...text.matchAll(/<a [^>]*>/g)].map((m) => m[0]).filter((a) => attr(a, "href") === r.filePath);
      const downloads = anchors.filter((a) => /\sdownload(="[^"]*")?[\s>]/.test(a));
      const views = anchors.filter((a) => !downloads.includes(a));
      expect(downloads.length, `${r.id}: one Download link`).toBe(1);
      expect(attr(downloads[0], "download")).toBe(r.downloadFileName);
      expect(attr(downloads[0], "target")).toBeUndefined();
      // cover, title and "View PDF"
      expect(views.length, `${r.id}: cover, title and View links`).toBe(3);
      for (const a of views) {
        expect(attr(a, "target")).toBe("_blank");
        expect(attr(a, "rel")).toBe("noopener noreferrer");
      }
    }
    for (const r of publicResources().filter((x) => x.externalUrl)) {
      const a = [...text.matchAll(/<a [^>]*>/g)].map((m) => m[0]).find((x) => attr(x, "href") === r.externalUrl);
      expect(a, r.id).toBeTruthy();
      expect(attr(a!, "rel")).toBe("noopener noreferrer");
    }
  });
}

for (const lang of LANGS) {
  test(`Documents link in header and footer, and Investors call to action, follow the catalog (${lang})`, async () => {
    const t = TEXT[lang];
    const { text } = await getText(`/${lang}`);
    const header = text.slice(text.indexOf("<header"), text.indexOf("</header>"));
    const footer = text.slice(text.lastIndexOf("<footer"));
    const link = `href="/${lang}/documents"`;
    expect(header.includes(link), "header link").toBe(showDocumentsInNavigation());
    expect(footer.includes(link), "footer link").toBe(showDocumentsInNavigation());
    if (showDocumentsInNavigation()) {
      expect(header).toMatch(new RegExp(`${link}[^>]*>${t.nav}<`));
      // placed right after Investors
      expect(header.indexOf(link)).toBeGreaterThan(header.indexOf(`href="/${lang}/investors"`));
      expect(header.indexOf(link)).toBeLessThan(header.indexOf(`href="/${lang}/blog"`));
    }

    const investors = (await getText(`/${lang}/investors`)).text;
    const cta = `href="/${lang}/documents#${categoryAnchor("investor")}"`;
    expect(investors.includes(cta), "Investors call to action").toBe(hasPublicResources("investor"));
    if (hasPublicResources("investor")) expect(investors).toMatch(new RegExp(`${cta}[^>]*>${t.investorsCta}<`));
  });
}

test("Documents pages: no investment/return/certification claims and no trademark regressions (TM-001)", async () => {
  for (const lang of LANGS) {
    const { text } = await getText(`/${lang}/documents`);
    const body = visibleText(text);
    expect(body.match(CLAIMS)?.[0], lang).toBeUndefined();
    expect(text.match(TRADEMARK_REGRESSIONS)?.[0], lang).toBeUndefined();
    // TM-001 footer line is still there
    expect(text).toContain("NITRICX™");
    expect(text).toContain("50255598");
  }
});

test("Documents structured data: WebPage + breadcrumb only, nothing about individual documents", async () => {
  for (const lang of LANGS) {
    const { text } = await getText(`/${lang}/documents`);
    const nodes = jsonLdNodes(text);
    const types = nodes.map((n) => n["@type"]);
    expect(types).toEqual(expect.arrayContaining(["WebPage", "BreadcrumbList"]));
    expect(types.filter((t) => !["Organization", "Brand", "Person", "WebSite", "WebPage", "BreadcrumbList"].includes(String(t)))).toEqual([]);
    const page = nodes.find((n) => n["@type"] === "WebPage")!;
    expect(page["@id"]).toBe(`${PROD}/${lang}/documents#webpage`);
    expect(JSON.stringify(nodes)).not.toMatch(/\.pdf|parentOrganization|sameAs|offers|VideoObject/);
  }
});
