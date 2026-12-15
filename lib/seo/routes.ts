import { postSlugs } from "@/lib/blog";

// Public, indexable, locale-less routes. /investors is intentionally excluded (noindex).
// New static pages must be added here; blog posts are picked up automatically.
export const staticRoutes = ["/", "/performance", "/ingredients", "/about", "/blog"] as const;

// /documents joins the sitemap only once it lists at least one published resource; while it
// is empty it is noindex. The caller passes isDocumentsPageIndexable() from lib/documents.ts
// (not imported here: this module is also bundled into proxy.ts, which must stay lean).
export function indexableRoutes({ documents = false }: { documents?: boolean } = {}): string[] {
  return [
    ...staticRoutes,
    ...(documents ? ["/documents"] : []),
    ...postSlugs.map((slug) => `/blog/${slug}`),
  ];
}

// Top-level segments that exist under /[lang]; used by the proxy to tell
// real pages from legacy / unknown URLs.
export const knownSegments = new Set(["", "performance", "ingredients", "about", "blog", "investors", "documents"]);
