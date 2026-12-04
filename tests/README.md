# SEO and release-readiness tests

Repeatable checks for the SEO work in `docs/audits/NITRICX_SEO_OPTIMIZATION_REPORT.md`.
They use only [Playwright Test](https://playwright.dev/docs/intro), with no other tools.

| Project | Folder | What it checks | Browser |
|---|---|---|---|
| `seo` | `tests/seo/` | `sitemap.xml`, `image-sitemap.xml`, `robots.txt`, metadata, canonical, hreflang, JSON-LD, historical Wix URLs (410), renamed images (308), 404s, internal links, `next/image` URLs fetched as Googlebot-Image, crawlable language switcher | No. It reads the raw server HTML with `fetch`, the way a crawler does before running JS |
| `desktop` / `mobile` | `tests/e2e/` | Pages load without console errors, images render, favicon and brand, menu and language switch, waitlist link, hero visible without JS, `prefers-reduced-motion`, home video attributes | Chromium at 1440×900 and Pixel 7 |

## Running them

```bash
npm install
npx playwright install chromium     # first time only, downloads the test browser
npm run build                       # tests run against the production build
npm run test:seo                    # starts `next start -p 3100` if nothing is listening there
```

- Only the crawler checks: `npm run test:seo -- --project=seo`
- One file: `npm run test:seo -- tests/seo/jsonld.spec.ts`
- **Against production** (GET/HEAD requests only, nothing is changed):
  `BASE_URL=https://www.nitricx.com npm run test:seo -- --project=seo`
  (PowerShell: `$env:BASE_URL="https://www.nitricx.com"; npm run test:seo -- --project=seo`)
- HTML report: `npx playwright show-report test-results/report`

## Production-equivalent run (Docker standalone)

`npm run test:seo` starts `next start`. Next.js warns that `next start` "does not work with
output: standalone", but it serves the same build. Production runs the **standalone server
inside Docker** (see `Dockerfile`), so validate a release candidate against a container:

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://www.nitricx.com -t app-nitricx:candidate-local .
docker run -d --rm --name nitricx-web-candidate -p 127.0.0.1:3101:3000 app-nitricx:candidate-local
BASE_URL=http://127.0.0.1:3101 npm run test:seo      # 88 passed
docker stop nitricx-web-candidate
```

On Windows with the repo in OneDrive, `docker build` fails with `invalid file request` (OneDrive
reparse points). Build from a plain copy instead:
`git ls-files -z -co --exclude-standard | tar --null -T - -cf - | tar -xf - -C <dir-outside-onedrive>`.
On the server, the same candidate can be tested through an SSH tunnel (`docs/audits/DEPLOY_RUNBOOK.md`, step D).

## Known issues

There are none right now: every test must pass, with no expected failures.
If a problem has to ship while it waits for a business or design decision, write a test
for the correct behavior and mark it `test.fail(true, "<reason + where it is documented>")`.
It then shows as an *expected failure*. Once the problem is fixed, the test **fails** on
purpose, as a reminder to remove the `test.fail()` line. (This is how the favicon, the
footer "Contact" link and the Performance hero photo were tracked until the 2026-12-04
release-readiness decisions.)

## Adding a page

- New static pages go in `lib/seo/routes.ts`. The sitemap, the metadata checks and the link
  checks pick them up from `sitemap.xml`, so no test needs to change.
- New historical URLs to retire go in `lib/seo/legacy.ts`. Add one example to `WIX_LEGACY` in
  `tests/seo/http-status.spec.ts`.
