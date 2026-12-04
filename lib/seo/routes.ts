import { postSlugs } from "@/lib/blog";

// Public, indexable, locale-less routes. /investors is intentionally excluded (noindex).
// New static pages must be added here; blog posts are picked up automatically.
export const staticRoutes = ["/", "/performance", "/ingredients", "/about", "/blog"] as const;

export function indexableRoutes(): string[] {
  return [...staticRoutes, ...postSlugs.map((slug) => `/blog/${slug}`)];
}

// Top-level segments that exist under /[lang]; used by the proxy to tell
// real pages from legacy / unknown URLs.
export const knownSegments = new Set(["", "performance", "ingredients", "about", "blog", "investors"]);
