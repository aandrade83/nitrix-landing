import { expect, test, type Page } from "@playwright/test";

const ROUTES = ["/en", "/es", "/en/performance", "/es/performance", "/en/ingredients", "/es/ingredients", "/en/about", "/es/about", "/en/blog", "/es/blog", "/en/blog/why-s7-works", "/es/blog/functional-beverage-market", "/en/investors"];

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 768;

/** Scroll through the page so lazy images and whileInView sections load */
async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo(0, 0);
  });
}

for (const route of ROUTES) {
  test(`${route}: loads without console errors and every visible image renders`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    const res = await page.goto(route, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    await scrollThrough(page);
    await page.waitForLoadState("networkidle");

    // Lazy images that never entered the viewport (e.g. inside the horizontal flavor scroller)
    // have not been requested yet: force them to load, then check every rendered image.
    const broken = await page.evaluate(async () => {
      const imgs = [...document.images].filter((i) => i.getBoundingClientRect().width > 0);
      await Promise.all(
        imgs.map((i) => {
          if (i.complete && i.currentSrc) return null;
          i.loading = "eager";
          return new Promise((r) => { i.addEventListener("load", r, { once: true }); i.addEventListener("error", r, { once: true }); setTimeout(r, 15000); });
        })
      );
      return imgs.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => decodeURIComponent((i.currentSrc || i.src).replace(location.origin, "")));
    });
    expect(broken).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("hero H1 is visible from the first paint, without waiting for JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/en");
  const h1 = page.locator("h1");
  await expect(h1).toContainText("FEEL");
  // The CSS entrance (.reveal-up) finishes in ≤ 1.5 s even with JS disabled
  await expect.poll(() => h1.evaluate((el) => +getComputedStyle(el).opacity), { timeout: 3000 }).toBe(1);
  await ctx.close();
});

test("prefers-reduced-motion: hero content is shown immediately, without animation", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/es", { waitUntil: "networkidle" });
  expect(errors, "no hydration mismatch for reduced-motion visitors").toEqual([]);
  // flavors stack vertically instead of the pinned horizontal scroll
  await expect(page.locator("#flavors")).toBeVisible();
  const state = await page.locator("h1").evaluate((el) => ({ opacity: getComputedStyle(el).opacity, animation: getComputedStyle(el).animationName }));
  expect(state).toEqual({ opacity: "1", animation: "none" });
  await ctx.close();
});

test("home video is muted, loops, plays inline and has a poster", async ({ page }) => {
  await page.goto("/en", { waitUntil: "networkidle" });
  const video = page.locator("video");
  await expect(video).toHaveAttribute("poster", /\.(webp|jpg)$/);
  const state = await video.evaluate((v: HTMLVideoElement) => ({ muted: v.muted, loop: v.loop, playsInline: v.playsInline, src: v.currentSrc }));
  expect(state).toMatchObject({ muted: true, loop: true, playsInline: true });
  expect(state.src).toMatch(/\/video\.mp4$/);
});

test("navigation and language switch keep the visitor on the equivalent page", async ({ page }) => {
  await page.goto("/en/ingredients");
  if (isMobile(page)) {
    const burger = page.locator('button[aria-controls="mobile-menu"]');
    await burger.click();
    await expect(page.locator("#mobile-menu")).toBeVisible();
    await expect(burger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(page.locator("#mobile-menu")).toBeHidden();
    await burger.click();
    await page.locator('#mobile-menu a[href="/en/about"]').click();
  } else {
    await page.locator('header a[href="/en/about"]').click();
  }
  await expect(page).toHaveURL(/\/en\/about$/);
  await expect(page.locator("h1")).toBeVisible();

  if (isMobile(page)) await page.locator('button[aria-controls="mobile-menu"]').click();
  await page.locator(`${isMobile(page) ? "#mobile-menu" : "header"} a[hreflang="es"]`).first().click();
  await expect(page).toHaveURL(/\/es\/about$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
});

test("Performance hero photo: visible on desktop, not downloaded on mobile", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", (r) => r.url().includes("nitricx-endurance-cyclist") && requested.push(r.url()));
  await page.goto("/en/performance", { waitUntil: "networkidle" });
  const photo = page.locator('img[src*="nitricx-endurance-cyclist"]');
  if (isMobile(page)) {
    await expect(photo).toBeHidden();
    expect(requested).toEqual([]);
  } else {
    await expect(photo).toBeVisible();
    expect(await photo.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  }
});

test("waitlist never confirms a sign-up that was not stored", async ({ page }) => {
  await page.goto("/es#waitlist");
  await page.locator("#waitlist-email").fill("test@example.com");
  await page.locator("#waitlist form button[type=submit]").click();
  await expect(page.locator("#waitlist [role=alert]")).toContainText("no se ha guardado");
  await expect(page.locator("#waitlist")).not.toContainText("Ya estás en la lista");
  await expect(page.locator("#waitlist-email")).toHaveValue("test@example.com");
});

test("'Get Early Access' reaches the waitlist section from any page", async ({ page }) => {
  await page.goto("/es/blog");
  if (isMobile(page)) await page.locator('button[aria-controls="mobile-menu"]').click();
  await page.locator(`${isMobile(page) ? "#mobile-menu" : "header"} a[href="/es#waitlist"]`).first().click();
  await expect(page).toHaveURL(/\/es#waitlist$/);
  await expect(page.locator("#waitlist")).toBeInViewport();
});
