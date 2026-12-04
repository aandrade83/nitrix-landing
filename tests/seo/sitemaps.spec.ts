import { expect, test } from "@playwright/test";
import { get, getText, locs, PROD, sitemapUrls, UA } from "../helpers";

test.describe("sitemap.xml", () => {
  test("is well-formed XML with only canonical https://www URLs", async () => {
    const { res, text } = await getText("/sitemap.xml");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/xml/);
    expect(text.startsWith("<?xml")).toBe(true);
    expect(text.trim().endsWith("</urlset>")).toBe(true);
    const urls = locs(text);
    expect(urls.length).toBeGreaterThanOrEqual(14);
    expect(new Set(urls).size).toBe(urls.length);
    for (const u of urls) expect(u.startsWith(`${PROD}/en`) || u.startsWith(`${PROD}/es`), u).toBe(true);
    // investors is noindex and must never be listed
    expect(urls.some((u) => u.includes("/investors"))).toBe(false);
  });

  test("every URL answers 200 directly (no redirect) and has hreflang alternates", async () => {
    const { text } = await getText("/sitemap.xml");
    const blocks = [...text.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
    for (const b of blocks) {
      const [loc] = locs(b);
      const alternates = [...b.matchAll(/hreflang="([^"]+)"\s+href="([^"]+)"/g)].map((m) => m[1]);
      expect(alternates.sort(), loc).toEqual(["en", "es", "x-default"]);
      const res = await get(loc);
      expect(res.status, loc).toBe(200);
    }
  });
});

test.describe("image-sitemap.xml", () => {
  test("lists only pages that are in sitemap.xml", async () => {
    const pages = await sitemapUrls();
    const { res, text } = await getText("/image-sitemap.xml");
    expect(res.status).toBe(200);
    expect(text).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"');
    const imagePages = [...text.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(imagePages.length).toBeGreaterThan(0);
    for (const p of imagePages) expect(pages, p).toContain(p);
  });

  test("every image is fetchable by Googlebot-Image and present in the page's server HTML", async () => {
    const { text } = await getText("/image-sitemap.xml");
    const blocks = [...text.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)];
    const checked = new Set<string>();
    for (const [, page, body] of blocks) {
      const { text: html } = await getText(page);
      for (const img of locs(body, "image:loc")) {
        const path = img.replace(PROD, "");
        expect(html.includes(path) || html.includes(encodeURIComponent(path)), `${path} in ${page}`).toBe(true);
        if (checked.has(img)) continue;
        checked.add(img);
        const res = await get(img, { method: "HEAD", ua: UA.googlebotImage });
        expect(res.status, img).toBe(200);
        expect(res.headers.get("content-type"), img).toMatch(/^image\//);
      }
    }
    expect(checked.size).toBeGreaterThan(0);
  });
});

test.describe("robots.txt", () => {
  test("allows crawling, lists both sitemaps and only uses fields Google supports", async () => {
    const { res, text } = await getText("/robots.txt");
    expect(res.status).toBe(200);
    expect(text).toMatch(/User-Agent: \*\s+Allow: \//i);
    expect(text).toContain(`Sitemap: ${PROD}/sitemap.xml`);
    expect(text).toContain(`Sitemap: ${PROD}/image-sitemap.xml`);
    // Nothing public may be blocked: legacy URLs must be crawled to see their 410,
    // /investors to see its noindex, /_next/image for Google Images.
    expect(text).not.toMatch(/^Disallow:\s*\/\S+/im);
    for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
      expect(line, line).toMatch(/^(user-agent|allow|disallow|sitemap):/i);
    }
  });
});
