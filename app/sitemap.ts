import type { MetadataRoute } from "next";
import { getPostDate, postSlugs } from "@/lib/blog";
import { locales } from "@/lib/i18n/config";
import { isDocumentsPageIndexable } from "@/lib/documents";
import { indexableRoutes } from "@/lib/seo/routes";
import { absoluteUrl, hreflangMap, localizedPath } from "@/lib/seo/site";

// Built once at build time (no request-time APIs) → static XML, HTTP 200.
// lastmod is only emitted where a real date exists (blog publication dates);
// static pages omit it instead of faking "now" on every build.
export default function sitemap(): MetadataRoute.Sitemap {
  const latestPost = postSlugs.map(getPostDate).filter(Boolean).sort().at(-1);

  return indexableRoutes({ documents: isDocumentsPageIndexable() }).flatMap((path) => {
    const slug = path.startsWith("/blog/") ? path.slice("/blog/".length) : undefined;
    const lastModified = slug ? getPostDate(slug) : path === "/blog" ? latestPost : undefined;

    return locales.map((lang) => ({
      url: absoluteUrl(localizedPath(lang, path)),
      ...(lastModified ? { lastModified } : {}),
      alternates: { languages: hreflangMap(path, true) },
    }));
  });
}
