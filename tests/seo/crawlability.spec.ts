import { expect, test } from "@playwright/test";
import { decode, get, getText, images, internalLinks, PROD, sitemapUrls, UA } from "../helpers";

test("every <img> in the server HTML has alt text and every next/image URL is fetchable by Googlebot-Image", async () => {
  const seen = new Set<string>();
  for (const url of [...(await sitemapUrls()), `${PROD}/en/investors`]) {
    const { text } = await getText(url);
    for (const img of images(text)) {
      expect(img.alt, `${url}: <img src=${img.src}> without alt`).not.toBeUndefined();
      const candidates = [img.src, ...(img.srcset ?? "").split(",").map((s) => s.trim().split(/\s+/)[0])].filter(Boolean) as string[];
      for (const src of candidates) {
        if (src.startsWith("data:") || seen.has(src)) continue;
        seen.add(src);
        const res = await get(src, { ua: UA.googlebotImage });
        expect(res.status, `${url}: ${src}`).toBe(200);
        expect(res.headers.get("content-type"), src).toMatch(/^image\//);
        if (src.startsWith("/_next/image")) {
          // The optimizer must serve a real image of the requested width, from a public original
          const original = decode(new URL(src, PROD).searchParams.get("url") ?? "")!;
          expect((await get(original, { method: "HEAD" })).status, original).toBe(200);
        }
      }
    }
  }
  expect([...seen].some((s) => s.startsWith("/_next/image"))).toBe(true);
});

test("the Performance hero photo is served through next/image with its EN/ES alt text", async () => {
  for (const [lang, alt] of [["en", "Endurance cyclist"], ["es", "Ciclista de resistencia"]]) {
    const { text } = await getText(`/${lang}/performance`);
    const hero = images(text).find((i) => i.src?.includes("nitricx-endurance-cyclist-mountain-road.jpg"));
    expect(hero, lang).toBeTruthy();
    expect(hero!.src).toMatch(/^\/_next\/image\?url=/);
    expect(hero!.alt).toContain(alt);
    expect(text).not.toContain("IMG_3188");
  }
});

test("all internal links in the server HTML resolve (200, or a redirect that ends in 200)", async () => {
  const links = new Map<string, string>();
  for (const url of await sitemapUrls()) {
    const { text } = await getText(url);
    for (const href of internalLinks(text)) if (!links.has(href)) links.set(href, url);
  }
  expect(links.size).toBeGreaterThan(10);
  const broken: string[] = [];
  for (const [href, from] of links) {
    let res = await get(href);
    for (let hops = 0; hops < 3 && res.status >= 300 && res.status < 400; hops++) res = await get(res.headers.get("location")!);
    if (res.status !== 200) broken.push(`${href} (${res.status}) linked from ${from}`);
  }
  expect(broken).toEqual([]);
});

test("footer 'Contact' is a mailto: link to the published contact address (no 404 page)", async () => {
  for (const [lang, label] of [["en", "Contact"], ["es", "Contacto"]]) {
    const { text } = await getText(`/${lang}`);
    const footer = text.slice(text.lastIndexOf("<footer"));
    expect(footer).toContain(`<a href="mailto:management@nitricx.com"`);
    expect(footer).toMatch(new RegExp(`href="mailto:management@nitricx.com"[^>]*>${label}<`));
    expect(footer).not.toContain(`/${lang}/contact"`);
  }
});

test("the language switcher is crawlable: real <a href hreflang> links to the equivalent page", async () => {
  for (const url of await sitemapUrls()) {
    const { text } = await getText(url);
    const path = new URL(url).pathname;
    const [, lang, ...rest] = path.split("/");
    const other = lang === "en" ? "es" : "en";
    const equivalent = `/${[other, ...rest].join("/")}`.replace(/\/$/, "");
    const switcher = [...text.matchAll(/<a [^>]*hrefLang="([^"]+)"[^>]*>/gi)].map((m) => ({
      hreflang: m[1],
      href: decode((m[0].match(/href="([^"]+)"/) ?? [])[1]),
    }));
    expect(switcher.find((s) => s.hreflang === other)?.href, url).toBe(equivalent);
    // and the equivalent page is reachable without JavaScript
    expect((await get(equivalent)).status, equivalent).toBe(200);
  }
});
