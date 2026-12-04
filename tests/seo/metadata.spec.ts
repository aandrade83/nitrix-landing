import { expect, test } from "@playwright/test";
import { getText, local, parseHead, PROD, sitemapUrls } from "../helpers";

const INVESTORS = [`${PROD}/en/investors`, `${PROD}/es/investors`];
// Hosts / strings that must never leak into public HTML
const LEAKS = /vercel\.app|wixstatic|wix\.com|localhost|127\.0\.0\.1|Palumbo Corporate/gi;

test("every sitemap page has complete, self-consistent metadata in the server HTML", async () => {
  const urls = await sitemapUrls();
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();

  for (const url of urls) {
    const { res, text } = await getText(url);
    expect(res.status, url).toBe(200);
    const h = parseHead(text);
    const lang = new URL(url).pathname.split("/")[1];

    expect(h.lang, url).toBe(lang === "es" ? "es" : "en");
    expect(h.title, url).toBeTruthy();
    expect(h.title!.match(/NitricX/gi)?.length ?? 0, `brand once in title: ${url}`).toBeLessThanOrEqual(1);
    expect(h.description?.length ?? 0, url).toBeGreaterThan(50);
    // Self-referencing canonical on the www host
    expect(h.canonical, url).toBe(url);
    // Reciprocal hreflang: en, es and x-default (→ en), absolute URLs
    expect(Object.keys(h.hreflang).sort(), url).toEqual(["en", "es", "x-default"]);
    const path = new URL(url).pathname.replace(/^\/(en|es)/, "");
    expect(h.hreflang.en).toBe(`${PROD}/en${path}`);
    expect(h.hreflang.es).toBe(`${PROD}/es${path}`);
    expect(h.hreflang["x-default"]).toBe(h.hreflang.en);
    // Indexable
    expect(h.robots ?? "", url).not.toMatch(/noindex/);
    // Social
    expect(h.meta("og:url"), url).toBe(url);
    expect(h.meta("og:title"), url).toBeTruthy();
    expect(h.meta("og:image"), url).toMatch(new RegExp(`^${PROD}/`));
    expect(h.meta("og:locale"), url).toBe(lang === "es" ? "es_ES" : "en_US");
    expect(h.meta("twitter:card"), url).toBe("summary_large_image");
    // Exactly one H1 rendered by the server (not injected by JS)
    expect((text.match(/<h1[\s>]/g) ?? []).length, url).toBe(1);
    expect([...new Set(text.match(LEAKS) ?? [])], url).toEqual([]);

    expect(titles.has(h.title!), `duplicate title: ${h.title}`).toBe(false);
    expect(descriptions.has(h.description!), `duplicate description on ${url}`).toBe(false);
    titles.set(h.title!, url);
    descriptions.set(h.description!, url);
  }
});

test("investors pages stay out of the index (noindex) and out of the sitemap", async () => {
  const urls = await sitemapUrls();
  for (const url of INVESTORS) {
    const { res, text } = await getText(url);
    expect(res.status).toBe(200);
    expect(parseHead(text).robots).toMatch(/noindex/);
    expect(urls).not.toContain(url);
  }
});

test("Open Graph image is reachable and 1200×630-friendly", async () => {
  const { text } = await getText(`${PROD}/en`);
  const og = parseHead(text).meta("og:image")!;
  const res = await fetch(local(og), { method: "HEAD" });
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toMatch(/^image\//);
  expect(parseHead(text).meta("og:image:width")).toBe("1200");
  expect(parseHead(text).meta("og:image:height")).toBe("630");
});
