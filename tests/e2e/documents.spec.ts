import { statSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { categoryAnchor, hasPublicResources, publicResources, showDocumentsInNavigation } from "@/lib/documents";

// DOC-001 — Documents & Resources center, in a real browser (desktop 1440×900 and Pixel 7).
// Expectations follow the catalog (lib/documents.ts): with a release build the page shows its
// empty state; with published PDFs (the PPM) the PDF tests run on the real document.

// Literal text inside a RegExp (titles may contain parentheses or "&")
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 768;
const firstPdf = () => publicResources().find((r) => r.resourceType === "pdf");
const H1 = { en: "Documents &", es: "Documentos y" };

async function openMenuIfMobile(page: Page) {
  if (!isMobile(page)) return "header";
  await page.locator('button[aria-controls="mobile-menu"]').click();
  await expect(page.locator("#mobile-menu")).toBeVisible();
  return "#mobile-menu";
}

for (const lang of ["en", "es"] as const) {
  test(`/${lang}/documents loads without errors and requests no PDF until the visitor asks`, async ({ page }) => {
    const errors: string[] = [];
    const pdfRequests: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("request", (r) => /\.pdf($|\?)/i.test(r.url()) && pdfRequests.push(r.url()));

    const res = await page.goto(`/${lang}/documents`, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toContainText(H1[lang]);
    // scroll through (lazy covers, hover states) and hover the first card
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 300) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 40));
      }
    });
    if (publicResources().length) await page.locator("article").first().hover();
    await page.waitForLoadState("networkidle");

    expect(pdfRequests).toEqual([]);
    expect(errors).toEqual([]);
    const broken = await page.evaluate(() =>
      [...document.images].filter((i) => i.getBoundingClientRect().width > 0 && !(i.complete && i.naturalWidth > 0)).map((i) => i.src)
    );
    expect(broken).toEqual([]);

    const empty = page.getByTestId("documents-empty");
    if (publicResources().length === 0) {
      await expect(empty).toBeVisible();
      await expect(page.locator("article")).toHaveCount(0);
    } else {
      await expect(empty).toHaveCount(0);
      await expect(page.locator("article")).toHaveCount(publicResources().length);
    }
  });
}

test("Documents is reachable from the main navigation (desktop header / mobile menu)", async ({ page }) => {
  await page.goto("/en/investors");
  const scope = await openMenuIfMobile(page);
  const link = page.locator(`${scope} a[href="/en/documents"]`);
  if (!showDocumentsInNavigation()) {
    await expect(link).toHaveCount(0);
    return;
  }
  await expect(link).toHaveText("Documents");
  await link.click();
  await expect(page).toHaveURL(/\/en\/documents$/);
  await expect(page.locator("h1")).toContainText(H1.en);
  if (isMobile(page)) {
    await page.locator('button[aria-controls="mobile-menu"]').click();
    // :not([hreflang]) leaves out the language switcher, which also links to this page
    await expect(page.locator('#mobile-menu a[href="/en/documents"]:not([hreflang])')).toHaveAttribute("aria-current", "page");
  }
});

test("language switch keeps the visitor on Documents", async ({ page }) => {
  await page.goto("/en/documents");
  const scope = await openMenuIfMobile(page);
  await page.locator(`${scope} a[hreflang="es"]`).first().click();
  await expect(page).toHaveURL(/\/es\/documents$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator("h1")).toContainText(H1.es);

  const back = await openMenuIfMobile(page);
  await page.locator(`${back} a[hreflang="en"]`).first().click();
  await expect(page).toHaveURL(/\/en\/documents$/);
});

test("Investors → 'View Investor Documents' leads to the investor documents", async ({ page }) => {
  await page.goto("/es/investors");
  const cta = page.getByRole("link", { name: "Consultar documentos para inversionistas" });
  if (!hasPublicResources("investor")) {
    await expect(cta).toHaveCount(0);
    return;
  }
  await cta.scrollIntoViewIfNeeded();
  await cta.click();
  await expect(page).toHaveURL(new RegExp(`/es/documents#${categoryAnchor("investor")}$`));
  await expect(page.locator(`#${categoryAnchor("investor")} h2`)).toBeInViewport();
});

test("View PDF: cover, title and button each open the PDF in a new tab with one click", async ({ page, context }) => {
  const pdf = firstPdf();
  test.skip(!pdf, "no published PDF in this build");
  await page.goto("/en/documents");
  const card = page.locator(`article#${pdf!.id}`);
  const targets = [
    card.locator("a[aria-hidden=true]"), // cover
    card.getByRole("heading").getByRole("link"),
    card.getByRole("link", { name: /^View PDF/ }),
  ];
  for (const target of targets) {
    const pages = context.pages().length;
    const [popup, response] = await Promise.all([
      page.waitForEvent("popup"),
      context.waitForEvent("response", (r) => r.url().endsWith(pdf!.filePath!)),
      target.click(),
    ]);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^application\/pdf/);
    expect(context.pages().length).toBe(pages + 1);
    // the visitor stays on the Documents page in the original tab
    await expect(page).toHaveURL(/\/en\/documents$/);
    await popup.close();
  }
});

test("Download PDF downloads the file under its descriptive name, without opening a tab", async ({ page, context }, testInfo) => {
  const pdf = firstPdf();
  test.skip(!pdf, "no published PDF in this build");
  await page.goto("/es/documents");
  let popups = 0;
  context.on("page", () => popups++);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator(`article#${pdf!.id}`).getByRole("link", { name: /^Descargar PDF/ }).click(),
  ]);
  expect(download.suggestedFilename()).toBe(pdf!.downloadFileName);
  const saved = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(saved);
  expect(statSync(saved).size).toBe(pdf!.fileSize);
  expect(popups).toBe(0);
  await expect(page).toHaveURL(/\/es\/documents$/);
});

test("keyboard: title → View → Download in tab order; Enter opens or downloads", async ({ page }) => {
  const pdf = firstPdf();
  test.skip(!pdf, "no published PDF in this build");
  await page.goto("/en/documents");
  const card = page.locator(`article#${pdf!.id}`);
  const title = card.getByRole("heading").getByRole("link");
  const view = card.getByRole("link", { name: /^View PDF/ });
  const download = card.getByRole("link", { name: /^Download PDF/ });

  // Accessible names say what is opened or downloaded
  await expect(view).toHaveAccessibleName(new RegExp(`View PDF.*${escapeRe(pdf!.title.en)}.*new tab`));
  await expect(download).toHaveAccessibleName(new RegExp(`Download PDF.*${escapeRe(pdf!.title.en)}`));
  // the cover duplicates the title link and is kept out of the tab order
  await expect(card.locator("a[aria-hidden=true]")).toHaveAttribute("tabindex", "-1");

  await title.focus();
  await page.keyboard.press("Tab");
  await expect(view).toBeFocused();
  const [popup] = await Promise.all([page.waitForEvent("popup"), page.keyboard.press("Enter")]);
  await popup.close();

  await view.focus();
  await page.keyboard.press("Tab");
  await expect(download).toBeFocused();
  const [file] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
  expect(file.suggestedFilename()).toBe(pdf!.downloadFileName);
});

test("responsive: no horizontal overflow and the header links never collide", async ({ page }) => {
  test.skip(isMobile(page), "viewport sweep runs once, in the desktop project");
  for (const width of [360, 390, 768, 820, 1024, 1180, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/en/documents", "/es/documents", "/es/investors"]) {
      await page.goto(path);
      const report = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        // content wider than the viewport (decorative, aria-hidden layers excluded)
        const overflow = [...document.querySelectorAll("main *, header *, footer *")]
          .filter((el) => !el.closest("[aria-hidden=true]") && !el.closest(".pointer-events-none"))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.right > vw + 1 || r.left < -1);
          })
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`);
        const ul = document.querySelector("header nav ul");
        const links = ul && getComputedStyle(ul).display !== "none" ? [...ul.querySelectorAll("a")] : [];
        const logo = document.querySelector("header nav > a")!.getBoundingClientRect();
        const right = (document.querySelector("header nav [role=group]") as HTMLElement | null)?.getBoundingClientRect();
        const ulBox = ul?.getBoundingClientRect();
        return {
          overflow: overflow.slice(0, 5),
          wrapped: links.filter((a) => a.getClientRects().length > 1 || a.getBoundingClientRect().height > 30).map((a) => a.textContent),
          collision:
            links.length > 0 && ulBox && right && right.width > 0 ? ulBox.left < logo.right + 8 || ulBox.right > right.left - 8 : false,
        };
      });
      expect(report, `${path} @ ${width}px`).toEqual({ overflow: [], wrapped: [], collision: false });
    }
  }
});
