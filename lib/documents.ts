import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
// Relative imports (no "@/" alias): next.config.ts imports this module to build the
// X-Robots-Tag headers of the document files (documentRobotsHeaders below).
import type { Locale } from "./i18n/config";

/**
 * Documents & Resources center: single source of truth for every downloadable or
 * linkable resource shown on /[lang]/documents (DOC-001).
 *
 * SERVER-ONLY. This module reads the file system at build time (to verify that every
 * published file really exists and matches its declared size), so importing it from a
 * Client Component fails the build. That is intentional: resources that are not
 * published, and their metadata, must never reach the browser bundle. Pass plain values
 * (booleans, hrefs) to Client Components instead.
 *
 * Adding a resource (see docs/implementation/DOC_001_DOCUMENTS_CENTER_REPORT.md):
 *   1. put the authorized file in public/documents/ and its cover in public/images/documents/
 *   2. add or update its entry below
 *   3. set publicationStatus: "published" only after written approval
 *
 * Search indexing (decided 2026-12-14, see the DOC-001 report): the Documents page is always
 * "noindex, follow" and stays out of the sitemap, and investor files are served with
 * "X-Robots-Tag: noindex". noindex is NOT access control: anything in public/ can be opened
 * by anyone who has (or guesses) its URL.
 */

export type DocumentCategory = "investor" | "corporate" | "product" | "scientific" | "certifications" | "videos";

export type ResourceType = "pdf" | "video" | "external-link";

/**
 * Only "published" resources are rendered, listed in the sitemap or linked from the
 * navigation. Any other status keeps the resource completely out of the public site
 * (its file must not be in public/ either: a status flag is not access control).
 */
export type PublicationStatus = "published" | "pending-approval" | "draft";

/** Search-engine policy. "noindex" keeps the page or file out of search results. */
export type IndexingPolicy = "index" | "noindex";

export interface ResourceThumbnail {
  /** Path under public/, e.g. /images/documents/nitricx-ppm-cover.webp */
  src: string;
  width: number;
  height: number;
}

export interface DocumentResource {
  /** Stable identifier (kebab-case). Also used as the HTML id of the card. */
  id: string;
  category: DocumentCategory;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  /** Legal entity that issues the document */
  issuer?: string;
  resourceType: ResourceType;
  /** File served from public/ (PDF, self-hosted video). Path starts with "/". */
  filePath?: string;
  /** Name proposed to the browser when the file is downloaded */
  downloadFileName?: string;
  /** External resource (video platform, third-party page). https only. */
  externalUrl?: string;
  /** First page / poster image, optimized (WebP) */
  thumbnail?: ResourceThumbnail;
  /** Exact size of the file in bytes. Verified against the real file at build time. */
  fileSize?: number;
  /** SHA-256 (hex) of the approved file. Verified at build time: a different file fails the build. */
  sha256?: string;
  pageCount?: number;
  /** Language the resource itself is written in (it is never translated) */
  language: Locale;
  /** ISO date (YYYY-MM-DD). Only a date confirmed by the issuer, never a file-system date. */
  publishedDate?: string;
  publicationStatus: PublicationStatus;
  /** Overrides the category / default policy for this resource's file and cover (X-Robots-Tag) */
  indexing?: IndexingPolicy;
  /** Ascending order inside its category */
  sortOrder: number;
}

/** Whether the Documents link appears in the header, mobile menu and footer. */
export type DocumentsNavigationMode = "when-available" | "always";

export const DOCUMENTS_CENTER: {
  navigation: DocumentsNavigationMode;
  pageIndexing: IndexingPolicy;
  defaultFileIndexing: IndexingPolicy;
} = {
  /**
   * "when-available": the link is shown only once at least one resource is published.
   * "always": the link is shown even while the catalog is empty (the page then shows its
   * empty state, and stays noindex and out of the sitemap either way).
   * Business decision pending before deployment (DOC-001 §14).
   */
  navigation: "when-available",
  /**
   * The Documents page itself. "noindex": robots "noindex, follow" and never in the sitemap,
   * even with published resources (investor-oriented content). "index": indexable and in the
   * sitemap once at least one resource is published.
   */
  pageIndexing: "noindex",
  /** Files under /documents/ and /images/documents/ without a category or resource policy */
  defaultFileIndexing: "noindex",
};

/** Display order of the categories and their localized labels. `anchor` is the section id. */
export const documentCategories: {
  key: DocumentCategory;
  anchor: string;
  label: Record<Locale, string>;
  /** Policy for the files of this category (falls back to DOCUMENTS_CENTER.defaultFileIndexing) */
  indexing?: IndexingPolicy;
}[] = [
  {
    key: "investor",
    anchor: "investor-documents",
    label: { en: "Investor Documents", es: "Documentos para Inversionistas" },
    indexing: "noindex",
  },
  { key: "corporate", anchor: "corporate-documents", label: { en: "Corporate Documents", es: "Documentos Corporativos" } },
  { key: "product", anchor: "product-information", label: { en: "Product Information", es: "Información de Producto" } },
  { key: "scientific", anchor: "scientific-resources", label: { en: "Scientific Resources", es: "Recursos Científicos" } },
  { key: "certifications", anchor: "certifications", label: { en: "Certifications", es: "Certificaciones" } },
  { key: "videos", anchor: "videos", label: { en: "Videos", es: "Videos" } },
];

export const catalog: DocumentResource[] = [
  {
    id: "nitricx-ppm-agreement",
    category: "investor",
    title: {
      en: "NitricX — Prospectus & Investment Agreement",
      es: "NitricX — Prospecto y Acuerdo de Inversión",
    },
    description: {
      en: "Corporate information, investment documentation and supporting business resources.",
      es: "Información corporativa, documentación de inversión y recursos comerciales de respaldo.",
    },
    issuer: "Palumbo Arosemena Holdings LLC",
    resourceType: "pdf",
    filePath: "/documents/nitricx-prospectus-investment-agreement.pdf",
    downloadFileName: "nitricx-prospectus-investment-agreement.pdf",
    // Page 1 of the PDF, rendered to WebP (960 px wide, Letter proportions); next/image resizes it
    thumbnail: { src: "/images/documents/nitricx-ppm-cover.webp", width: 960, height: 1243 },
    // Byte-identical copy of "NitricX - PPM  Agreement.pdf" (54 pages, 11,608,596 bytes).
    // The build fails if the file in public/ differs in size or hash.
    fileSize: 11_608_596,
    sha256: "a5e17bf9f77a56c9917aa956b11735a7d9e1f7ddcdbc6dcadbe926603196376a",
    pageCount: 54,
    language: "en",
    // Owner decision 2026-12-14: published with the first Documents release. The PDF and its
    // cover are kept out of git (.git/info/exclude) until publication is expressly authorized
    // (legal + contractual review: see the DOC-001 report, "Confirmaciones pendientes").
    publicationStatus: "published",
    sortOrder: 10,
  },
];

// ─── Queries ────────────────────────────────────────────────────────────────

function allResources(): DocumentResource[] {
  return catalog;
}

let cachedPublic: DocumentResource[] | undefined;

/** Published resources, validated, sorted by category order then sortOrder. */
export function publicResources(): DocumentResource[] {
  if (!cachedPublic) {
    const order = new Map(documentCategories.map((c, i) => [c.key, i]));
    cachedPublic = allResources()
      .filter((r) => r.publicationStatus === "published")
      .map(validateResource)
      .sort((a, b) => order.get(a.category)! - order.get(b.category)! || a.sortOrder - b.sortOrder);
  }
  return cachedPublic;
}

/** Resources that exist in the catalog but must not appear anywhere on the public site. */
export function unpublishedResources(): DocumentResource[] {
  return allResources().filter((r) => r.publicationStatus !== "published");
}

/** Categories with at least one published resource, in display order. */
export function publicCategories() {
  const resources = publicResources();
  return documentCategories
    .map((category) => ({ ...category, resources: resources.filter((r) => r.category === category.key) }))
    .filter((c) => c.resources.length > 0);
}

export function hasPublicResources(category?: DocumentCategory): boolean {
  return publicResources().some((r) => !category || r.category === category);
}

/** Documents link in header, mobile menu and footer */
export function showDocumentsInNavigation(): boolean {
  return DOCUMENTS_CENTER.navigation === "always" || hasPublicResources();
}

/**
 * Whether the Documents page may be indexed and listed in the sitemap: only if the page
 * policy allows it AND something is published (an empty page is never indexed).
 */
export function isDocumentsPageIndexable(): boolean {
  return DOCUMENTS_CENTER.pageIndexing === "index" && hasPublicResources();
}

/** Effective policy of a resource's file: resource → category → default */
export function resourceIndexing(r: DocumentResource): IndexingPolicy {
  return r.indexing ?? documentCategories.find((c) => c.key === r.category)?.indexing ?? DOCUMENTS_CENTER.defaultFileIndexing;
}

/**
 * X-Robots-Tag headers for next.config.ts `headers()`. PDFs cannot carry a robots meta tag,
 * so their policy travels in the HTTP response. A catch-all rule covers every file under
 * /documents/ and /images/documents/ (even one missing from the catalog); the per-resource
 * rules come after it and win (Next.js: for the same key, the last matching rule applies).
 * "all" is the explicit opposite of "noindex", used when a resource is allowed in search.
 */
export function documentRobotsHeaders(): { source: string; headers: { key: string; value: string }[] }[] {
  const tag = (policy: IndexingPolicy) => [{ key: "X-Robots-Tag", value: policy === "index" ? "all" : "noindex" }];
  const base = DOCUMENTS_CENTER.defaultFileIndexing;
  return [
    { source: "/documents/:path*", headers: tag(base) },
    { source: "/images/documents/:path*", headers: tag(base) },
    ...publicResources().flatMap((r) =>
      [r.filePath, r.thumbnail?.src]
        .filter((path): path is string => !!path)
        .map((source) => ({ source, headers: tag(resourceIndexing(r)) }))
    ),
  ];
}

/** Anchor of a category section on the Documents page */
export function categoryAnchor(category: DocumentCategory): string {
  return documentCategories.find((c) => c.key === category)!.anchor;
}

// ─── Build-time validation ──────────────────────────────────────────────────

const publicDir = () => join(process.cwd(), "public");

function fail(resource: DocumentResource, problem: string): never {
  throw new Error(`[documents] "${resource.id}": ${problem} (lib/documents.ts)`);
}

/**
 * A published resource must be complete and its files must exist, so the page can never
 * show a broken card or a dead link. Runs while the pages are prerendered (next build).
 */
function validateResource(r: DocumentResource): DocumentResource {
  for (const lang of ["en", "es"] as const) {
    if (!r.title[lang]?.trim() || !r.description[lang]?.trim()) fail(r, `missing ${lang} title or description`);
  }
  if (r.publishedDate && !/^\d{4}-\d{2}-\d{2}$/.test(r.publishedDate)) fail(r, "publishedDate must be YYYY-MM-DD");

  if (r.filePath) {
    if (!r.filePath.startsWith("/")) fail(r, "filePath must start with /");
    const file = join(publicDir(), r.filePath);
    if (!existsSync(file)) fail(r, `file not found: public${r.filePath}`);
    const size = statSync(file).size;
    if (r.fileSize !== undefined && r.fileSize !== size) fail(r, `fileSize is ${r.fileSize} but public${r.filePath} has ${size} bytes`);
    if (r.sha256 && createHash("sha256").update(readFileSync(file)).digest("hex") !== r.sha256) {
      fail(r, `public${r.filePath} is not the approved file (SHA-256 mismatch)`);
    }
  }
  if (r.thumbnail && !existsSync(join(publicDir(), r.thumbnail.src))) fail(r, `thumbnail not found: public${r.thumbnail.src}`);
  if (r.externalUrl && !r.externalUrl.startsWith("https://")) fail(r, "externalUrl must use https");

  switch (r.resourceType) {
    case "pdf":
      if (!r.filePath?.endsWith(".pdf")) fail(r, "a PDF needs a filePath ending in .pdf");
      if (!r.downloadFileName?.endsWith(".pdf")) fail(r, "a PDF needs a downloadFileName ending in .pdf");
      if (!r.fileSize || !r.pageCount) fail(r, "a PDF needs fileSize and pageCount");
      break;
    case "video":
      if (!r.filePath && !r.externalUrl) fail(r, "a video needs a filePath or an externalUrl");
      break;
    case "external-link":
      if (!r.externalUrl) fail(r, "an external link needs an externalUrl");
      break;
  }
  return r;
}

// ─── Formatting ─────────────────────────────────────────────────────────────

const numberLocale: Record<Locale, string> = { en: "en-US", es: "es-ES" };

/** 11608596 → "11.1 MB" (en) / "11,1 MB" (es). Binary units, as browsers and Windows show them. */
export function formatFileSize(bytes: number, lang: Locale): string {
  const mb = bytes / 1024 / 1024;
  const [value, unit] = mb >= 1 ? [mb, "MB"] : [bytes / 1024, "KB"];
  return `${new Intl.NumberFormat(numberLocale[lang], { maximumFractionDigits: 1 }).format(value)} ${unit}`;
}

/** "2026-12-14" → "December 14, 2026" / "14 de diciembre de 2026" */
export function formatDate(isoDate: string, lang: Locale): string {
  return new Intl.DateTimeFormat(numberLocale[lang], { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${isoDate}T00:00:00Z`));
}

/** Name of a document language, in the visitor's language */
export const languageNames: Record<Locale, Record<Locale, string>> = {
  en: { en: "English", es: "Spanish" },
  es: { en: "inglés", es: "español" },
};
