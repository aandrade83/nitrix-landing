import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/site";

// Everything public stays crawlable — including JS, CSS, images, video and the
// legacy Wix URLs, which must be fetched for Google to see their 404/410 status.
// /investors and /documents are kept out of the index with a noindex meta tag (and the
// document files with an X-Robots-Tag header), which only works if crawling is allowed,
// so they are not disallowed here either.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: ["Googlebot", "Googlebot-Image"], allow: "/" },
    ],
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/image-sitemap.xml`],
    // No `Host:` line: Google and Bing ignore it (Google only reads user-agent, allow,
    // disallow and sitemap). The canonical host is enforced by redirects + rel=canonical.
  };
}
