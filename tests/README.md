# SEO and release-readiness tests

Repeatable checks for the SEO work in `docs/audits/NITRICX_SEO_OPTIMIZATION_REPORT.md`.
They use only [Playwright Test](https://playwright.dev/docs/intro), with no other tools.

| Project | Folder | What it checks | Browser |
|---|---|---|---|
| `seo` | `tests/seo/` | `sitemap.xml`, `image-sitemap.xml`, `robots.txt`, metadata, canonical, hreflang, JSON-LD (brand, founder and legal entity), historical Wix URLs (410), renamed images (308), 404s, internal links, `next/image` URLs fetched as Googlebot-Image, crawlable language switcher, trademark notices (TM-001 / SEO-002), Documents center (DOC-001) | No. It reads the raw server HTML with `fetch`, the way a crawler does before running JS |
| `desktop` / `mobile` | `tests/e2e/` | Pages load without console errors, images render, favicon and brand, menu and language switch, waitlist link, hero visible without JS, `prefers-reduced-motion`, home video attributes | Chromium at 1440×900 and Pixel 7 |

## Running them

```bash
npm install
npx playwright install chromium     # first time only, downloads the test browser
npm run build                       # tests run against the production build
npm run test:seo                    # starts `next start -p 3100` if nothing is listening there
```

Expected result (2026-12-17, SEO-002): **134 passed, 1 skipped, 0 failed** (135 tests). The skipped test is the
Documents viewport sweep, which by design runs only in the `desktop` project.

Run `npx tsc --noEmit` **after** `npm run build`: the `PageProps` / `LayoutProps` types are
generated into `.next/types` by the build.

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
BASE_URL=http://127.0.0.1:3101 npm run test:seo      # 133 passed, 2 skipped: the public/ file-system check runs only without BASE_URL
docker stop nitricx-web-candidate
```

On Windows with the repo in OneDrive, `docker build` fails with `invalid file request` (OneDrive
reparse points), and the local `node_modules` can also get corrupted (`tsc`: "File appears to be
binary"). Build and test from a plain copy instead:
`git ls-files -z -co --exclude-standard | tar --null -T - -cf - | tar -xf - -C <dir-outside-onedrive>`,
then `npm ci` in that copy.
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

## Documents center (DOC-001)

`tests/seo/documents.spec.ts` and `tests/e2e/documents.spec.ts` follow the catalog in
`lib/documents.ts`. With the published PPM they open and download the real PDF, check that the
bytes served are identical to the approved file (SHA-256), the `X-Robots-Tag: noindex` header,
the `noindex, follow` page policy, the navigation links and that no PDF is requested on page load.
If no resource were published, the PDF checks would be skipped and the empty state checked instead.

The PDF (`public/documents/nitricx-prospectus-investment-agreement.pdf`) and its cover
(`public/images/documents/nitricx-ppm-cover.webp`) are versioned in git since DOC-001 (#5), so a
clean copy and the Docker context include them. `lib/documents.ts` checks at build time that every
published file exists and matches its size and SHA-256: the build fails on purpose if they differ.

## Founder, legal entity and trademark (SEO-002)

- `tests/seo/jsonld.spec.ts`: brand (`#organization`, `#brand`), founder (`#founder`) and legal entity
  (`#legal-entity`) nodes, the About page as `AboutPage`, and the home page staying brand-centred.
  Unconfirmed data (`alternateName`, `sameAs`) must not be emitted: see `lib/seo/entities.ts`.
- `tests/seo/metadata.spec.ts`: About title, description, Open Graph, X, canonical, hreflang, headings,
  and the legal entity described as organized in Wyoming, without an unconfirmed company number.
- `tests/seo/trademark.spec.ts`: no ®, "registered" or previous application number anywhere; Credentials
  keeps the U.S. trademark application, Serial No. 50255598 and the USPTO link; the simplified footer notice
  on every page; NITRICX™ in the prominent mentions and never the mixed-case form with a symbol.
  TM-002: no page (sitemap URLs, Investors and Documents in EN/ES) stresses that the application is
  pending; exact neutral texts on Home, Ingredients and Investors; S7® and Bluava® intact; the Investors
  roadmap does not list the trademark milestone; the retired NitricX® assets return 404 and are not referenced.
