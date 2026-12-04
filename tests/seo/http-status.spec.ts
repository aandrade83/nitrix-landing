import { expect, test } from "@playwright/test";
import { BASE, get, getText, parseHead } from "../helpers";

// URLs of the previous Wix site (corporate consulting) found in the Wayback Machine index
// and Wix's standard URL patterns. They must answer 410, stay crawlable and say noindex.
const WIX_LEGACY = [
  "/home",
  "/services",
  "/projects",
  "/s-projects-basic",
  "/tools-and-tips",
  "/privacy-policie",
  "/book-online",
  "/service-page/strategy-consulting",
  "/profile/someone/profile",
  "/post/some-article",
  "/services?lang=es",
  "/SERVICES",
];

// Images renamed for SEO: the old public URLs redirect permanently to the new file
const RENAMED_IMAGES: Record<string, string> = {
  "/images/ceo.png": "/images/about/giovanni-carlo-palumbo-founder-nitricx.png",
  "/images/performance.png": "/images/products/nitricx-performance-drink-12-oz-can.png",
  "/images/plants.png": "/images/ingredients/nitricx-s7-plant-based-blend-ingredients.png",
  "/images/flavors/grape.png": "/images/products/nitricx-grape-12-oz-can-flavor-label.png",
  "/images/black.png": "/images/products/nitricx-black-cherry-12-oz-can.png",
};

test.describe("historical Wix URLs", () => {
  for (const path of WIX_LEGACY) {
    test(`${path} → 410 Gone, noindex, no redirect`, async () => {
      const { res, text } = await getText(path);
      expect(res.status).toBe(410);
      expect(res.headers.get("location")).toBeNull();
      expect(parseHead(text).robots).toMatch(/noindex/);
    });
  }
});

test("legacy URL with a trailing slash: one 308 (Next.js slash normalization), then 410", async () => {
  const first = await get("/services/");
  expect(first.status).toBe(308);
  const target = new URL(first.headers.get("location")!, BASE).pathname;
  expect(target).toBe("/services");
  expect((await get(target)).status).toBe(410);
});

test.describe("renamed images", () => {
  for (const [from, to] of Object.entries(RENAMED_IMAGES)) {
    test(`${from} → 308 → ${to} (200 image)`, async () => {
      const res = await get(from);
      expect(res.status).toBe(308);
      expect(new URL(res.headers.get("location")!, BASE).pathname).toBe(to);
      const target = await get(to, { method: "HEAD" });
      expect(target.status).toBe(200);
      expect(target.headers.get("content-type")).toMatch(/^image\//);
    });
  }
});

test.describe("non-existent resources answer a real 404 (no soft 404, no redirect chain)", () => {
  for (const path of ["/en/this-page-does-not-exist", "/es/blog/no-such-post", "/this-page-does-not-exist", "/images/does-not-exist.png", "/video-missing.mp4"]) {
    test(path, async () => {
      const res = await get(path);
      expect(res.status).toBe(404);
    });
  }
});

test.describe("locale-less pages redirect to a localized page", () => {
  for (const [path, accept, expected] of [
    ["/", "en-US,en;q=0.9", "/en"],
    ["/about", "es-ES,es;q=0.9", "/es/about"],
    ["/blog/why-s7-works", "en", "/en/blog/why-s7-works"],
  ] as const) {
    test(`${path} (${accept}) → ${expected}`, async () => {
      const res = await get(path, { headers: { "accept-language": accept } });
      expect([307, 308]).toContain(res.status);
      expect(new URL(res.headers.get("location")!, BASE).pathname).toBe(expected);
      expect((await get(expected)).status).toBe(200);
    });
  }
});
