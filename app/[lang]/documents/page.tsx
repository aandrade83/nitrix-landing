import type { Metadata } from "next";
import DocumentsHero from "@/components/pages/documents/DocumentsHero";
import DocumentLibrary from "@/components/pages/documents/DocumentLibrary";
import { resolveLocale } from "@/lib/i18n/server";
import JsonLd from "@/components/seo/JsonLd";
import { webPageGraph } from "@/lib/seo/jsonld";
import { staticPageMetadata } from "@/lib/seo/metadata";
import { pageText } from "@/lib/seo/pages";
import { isDocumentsPageIndexable, publicCategories } from "@/lib/documents";

// Documents & Resources center (DOC-001). Catalog and publication rules: lib/documents.ts.
// Indexing policy (DOCUMENTS_CENTER.pageIndexing): "noindex, follow" and out of the sitemap,
// also once documents are published. No structured data is emitted for individual documents.
export async function generateMetadata({ params }: PageProps<"/[lang]/documents">): Promise<Metadata> {
  const indexable = isDocumentsPageIndexable();
  return staticPageMetadata("documents", await resolveLocale(params), { noindex: !indexable, follow: !indexable });
}

export default async function DocumentsPage({ params }: PageProps<"/[lang]/documents">) {
  const lang = await resolveLocale(params);
  const t = pageText.documents[lang];
  const graph = webPageGraph({
    lang,
    path: "/documents",
    name: t.title,
    description: t.description,
    breadcrumbs: [
      { name: pageText.home[lang].crumb, path: "/" },
      { name: t.crumb, path: "/documents" },
    ],
    images: [],
  });
  return (
    <>
      <JsonLd data={graph} />
      <div className="noise" aria-hidden="true" />
      <DocumentsHero lang={lang} />
      <DocumentLibrary lang={lang} categories={publicCategories()} />
    </>
  );
}
