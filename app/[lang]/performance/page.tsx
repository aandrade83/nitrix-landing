import type { Metadata } from "next";
import PerformanceHero from "@/components/pages/performance/PerformanceHero";
import BenefitsGrid from "@/components/pages/performance/BenefitsGrid";
import ScienceSection from "@/components/pages/performance/ScienceSection";
import LifestyleSection from "@/components/pages/performance/LifestyleSection";
import PerformanceCTA from "@/components/pages/performance/PerformanceCTA";
import { resolveLocale } from "@/lib/i18n/server";
import JsonLd from "@/components/seo/JsonLd";
import { webPageGraph } from "@/lib/seo/jsonld";
import { staticPageMetadata } from "@/lib/seo/metadata";
import { pageText } from "@/lib/seo/pages";
import { performanceCan, performanceHeroImage } from "@/lib/seo/images";

export async function generateMetadata({ params }: PageProps<"/[lang]/performance">): Promise<Metadata> {
  return staticPageMetadata("performance", await resolveLocale(params));
}

export default async function PerformancePage({ params }: PageProps<"/[lang]/performance">) {
  const lang = await resolveLocale(params);
  const t = pageText.performance[lang];
  const graph = webPageGraph({
    lang,
    path: "/performance",
    name: t.title,
    description: t.description,
    breadcrumbs: [
      { name: pageText.home[lang].crumb, path: "/" },
      { name: t.crumb, path: "/performance" },
    ],
    images: [performanceCan, performanceHeroImage],
  });
  return (
    <>
      <JsonLd data={graph} />
      <div className="noise" aria-hidden="true" />
      <PerformanceHero />
      <BenefitsGrid />
      <ScienceSection />
      <LifestyleSection />
      <PerformanceCTA />
    </>
  );
}
