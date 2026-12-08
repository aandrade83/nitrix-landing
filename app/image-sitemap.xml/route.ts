import { blogImages } from "@/lib/blog";
import { locales } from "@/lib/i18n/config";
import { indexableImages } from "@/lib/seo/images";
import { absoluteUrl, localizedPath } from "@/lib/seo/site";

// Prerendered at build time → static file served with HTTP 200
export const dynamic = "force-static";

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/**
 * Google image sitemap (https://developers.google.com/search/docs/crawling-indexing/sitemaps/image-sitemaps).
 * One <url> per localized page, listing the official images rendered on it.
 * Only <image:loc> is used: Google deprecated image:title/caption/license in 2022.
 */
export function GET() {
  const images = indexableImages(blogImages());

  // page path → image URLs (deduplicated, order preserved)
  const byPage = new Map<string, Set<string>>();
  for (const img of images) {
    for (const page of img.pages) {
      if (!byPage.has(page)) byPage.set(page, new Set());
      byPage.get(page)!.add(absoluteUrl(img.src));
    }
  }

  const urls = [...byPage.entries()].flatMap(([page, srcs]) =>
    locales.map(
      (lang) =>
        `  <url>\n    <loc>${escapeXml(absoluteUrl(localizedPath(lang, page)))}</loc>\n` +
        [...srcs].map((src) => `    <image:image>\n      <image:loc>${escapeXml(src)}</image:loc>\n    </image:image>`).join("\n") +
        `\n  </url>`
    )
  );

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    urls.join("\n") +
    `\n</urlset>\n`;

  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
