import type { Metadata } from "next";
import InvestorsHero from "@/components/pages/investors/InvestorsHero";
import MarketOpportunity from "@/components/pages/investors/MarketOpportunity";
import DifferentiatorSection from "@/components/pages/investors/DifferentiatorSection";
import RoadmapSection from "@/components/pages/investors/RoadmapSection";
import PartnersSection from "@/components/pages/investors/PartnersSection";
import InvestorCTA from "@/components/pages/investors/InvestorCTA";
import { resolveLocale } from "@/lib/i18n/server";
import JsonLd from "@/components/seo/JsonLd";
import { webPageGraph } from "@/lib/seo/jsonld";
import { staticPageMetadata } from "@/lib/seo/metadata";
import { pageText } from "@/lib/seo/pages";
import { categoryAnchor, hasPublicResources } from "@/lib/documents";
import { localizeHref } from "@/lib/i18n/config";

export async function generateMetadata({ params }: PageProps<"/[lang]/investors">): Promise<Metadata> {
  return staticPageMetadata("investors", await resolveLocale(params));
}

export default async function InvestorsPage({ params }: PageProps<"/[lang]/investors">) {
  const lang = await resolveLocale(params);
  const t = pageText.investors[lang];
  const graph = webPageGraph({
    lang,
    path: "/investors",
    name: t.title,
    description: t.description,
    breadcrumbs: [
      { name: pageText.home[lang].crumb, path: "/" },
      { name: t.crumb, path: "/investors" },
    ],
    images: [],
  });
  return (
    <>
      <JsonLd data={graph} />
      <div className="noise" aria-hidden="true" />
      <InvestorsHero />
      <MarketOpportunity />
      <DifferentiatorSection />
      <RoadmapSection />
      <PartnersSection />
      <InvestorCTA
        documentsHref={
          hasPublicResources("investor") ? `${localizeHref(lang, "/documents")}#${categoryAnchor("investor")}` : undefined
        }
      />
    </>
  );
}
