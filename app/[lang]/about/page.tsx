import type { Metadata } from "next";
import AboutHero from "@/components/pages/about/AboutHero";
import FounderSection from "@/components/pages/about/FounderSection";
import MissionSection from "@/components/pages/about/MissionSection";
import { resolveLocale } from "@/lib/i18n/server";
import JsonLd from "@/components/seo/JsonLd";
import { IDS, webPageGraph } from "@/lib/seo/jsonld";
import { staticPageMetadata } from "@/lib/seo/metadata";
import { pageText } from "@/lib/seo/pages";
import { founderImage } from "@/lib/seo/images";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  return staticPageMetadata("about", await resolveLocale(params));
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const lang = await resolveLocale(params);
  const t = pageText.about[lang];
  const graph = webPageGraph({
    lang,
    path: "/about",
    name: t.title,
    description: t.description,
    // SEO-002: the page is about the NitricX organization; its main subject is the founder
    type: "AboutPage",
    about: { "@id": IDS.organization },
    mainEntity: { "@id": IDS.founder },
    mentions: [{ "@id": IDS.legalEntity }, { "@id": IDS.brand }],
    breadcrumbs: [
      { name: pageText.home[lang].crumb, path: "/" },
      { name: t.crumb, path: "/about" },
    ],
    images: [founderImage],
  });
  return (
    <>
      <JsonLd data={graph} />
      <div className="noise" aria-hidden="true" />
      <AboutHero />
      <FounderSection lang={lang} />
      <MissionSection lang={lang} />
    </>
  );
}
