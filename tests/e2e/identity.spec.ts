import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import { get, getText, parseHead } from "../helpers";

test("favicon and icons are declared and reachable", async () => {
  const { text } = await getText("/en");
  const { icons } = parseHead(text);
  expect(icons.some((i) => i.rel === "icon"), JSON.stringify(icons)).toBe(true);
  for (const icon of icons) {
    const res = await get(icon.href!);
    expect(res.status, icon.href).toBe(200);
    expect(res.headers.get("content-type"), icon.href).toMatch(/^image\//);
  }
});

// MD5 of the create-next-app favicon that the site used before the official badge
const DEFAULT_NEXT_FAVICON_MD5 = "c30c7d42707a47a3f4591831641e50dc";

test("official favicon set: favicon.ico, 192/512 PNG icons and Apple touch icon", async () => {
  const { text } = await getText("/es/blog");
  const { icons } = parseHead(text);
  const bytes = Buffer.from(await (await get("/favicon.ico")).arrayBuffer());
  expect(createHash("md5").update(bytes).digest("hex")).not.toBe(DEFAULT_NEXT_FAVICON_MD5);
  expect(icons.filter((i) => i.rel === "icon").map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(icons.find((i) => i.rel === "apple-touch-icon")?.sizes).toBe("180x180");
});

test("brand name is visible in header and footer on every viewport", async ({ page }) => {
  for (const lang of ["en", "es"]) {
    await page.goto(`/${lang}/ingredients`);
    const header = page.locator("header nav a").first();
    await expect(header).toHaveText("NITRICX™");
    await expect(header).toHaveAttribute("href", `/${lang}`);
    await expect(page.locator("footer a").first()).toHaveText("NITRICX™");
  }
});
