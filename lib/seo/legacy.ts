// URLs left over from the previous Wix site (Palumbo Corporate Strategies — corporate
// consulting). None of them has an equivalent page on the NitricX site, so they answer
// 410 Gone. For Google a 404 and a 410 are both valid ways to drop a URL ("all 4xx errors,
// except 429, are treated the same"); 410 states the removal is intentional and permanent,
// with no guarantee of faster removal. Redirecting them to the home page would be treated
// as a soft 404 and keep the wrong association alive.
//
// Sources: Wayback Machine CDX index for nitricx.com (captures 2026-06 → 2026-07) plus
// the URL prefixes Wix generates for its standard apps (services, members, blog, forum).
// They must stay crawlable (not disallowed in robots.txt) so Google can see the 410.

/** Exact paths (lower-case, no trailing slash) */
const LEGACY_EXACT = new Set([
  "/home",
  "/services",
  "/projects",
  "/s-projects-basic",
  "/tools-and-tips",
  "/privacy-policie",
  "/blank",
  "/book-online",
  "/plans-pricing",
  "/team",
  "/portfolio",
  "/clients",
  "/funds",
  "/investment-funds",
]);

/** Path prefixes of Wix-generated pages (service pages, member profiles, blog posts…) */
const LEGACY_PREFIXES = [
  "/service-page/",
  "/services-",
  "/profile/",
  "/post/",
  "/blog-1",
  "/group/",
  "/forum",
  "/event-details/",
  "/members",
  "/account/",
  "/copy-of-",
  "/blank-",
  "/general-",
  "/s-projects",
  "/project-",
  "/projects-",
];

export function isLegacyWixPath(pathname: string): boolean {
  const p = decodeURIComponentSafe(pathname).toLowerCase().replace(/\/+$/, "") || "/";
  if (LEGACY_EXACT.has(p)) return true;
  return LEGACY_PREFIXES.some((prefix) => p.startsWith(prefix));
}

function decodeURIComponentSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** Minimal 410 page: noindex, no brand association with the old corporate content. */
export function goneResponse(): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>410 — Page removed</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#050507;color:#fff;font-family:system-ui,sans-serif;text-align:center}a{color:#e10a1e}</style>
</head>
<body>
<main>
<h1>410 — This page no longer exists</h1>
<p>This URL belonged to a previous website and has been permanently removed.</p>
<p><a href="/en">NitricX (English)</a> · <a href="/es">NitricX (Español)</a></p>
</main>
</body>
</html>`;
  return new Response(html, {
    status: 410,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
