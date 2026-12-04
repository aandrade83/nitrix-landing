import { serializeJsonLd } from "@/lib/seo/jsonld";

// Renders structured data in the server HTML so crawlers get it without running JS
export default function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
