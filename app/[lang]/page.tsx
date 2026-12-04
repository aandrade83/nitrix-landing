import type { Metadata } from "next";
import Hero from "@/components/sections/Hero";
import FlowSection from "@/components/sections/FlowSection";
import FlavorScroll from "@/components/sections/FlavorScroll";
import FormulaSection from "@/components/sections/FormulaSection";
import CredentialsSection from "@/components/sections/CredentialsSection";
import Waitlist from "@/components/sections/Waitlist";
import JsonLd from "@/components/seo/JsonLd";
import { resolveLocale } from "@/lib/i18n/server";
import { canImage, flavorKeys, s7BlendImage } from "@/lib/seo/images";
import { allProductNodes, webPageGraph } from "@/lib/seo/jsonld";
import { staticPageMetadata } from "@/lib/seo/metadata";
import { pageText } from "@/lib/seo/pages";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  return staticPageMetadata("home", await resolveLocale(params));
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = await resolveLocale(params);
  const t = pageText.home[lang];

  return (
    <>
      <JsonLd
        data={webPageGraph({
          lang,
          path: "/",
          name: t.title,
          description: t.description,
          images: [...flavorKeys.map((f) => canImage(f, "label")), s7BlendImage],
          extra: allProductNodes(lang),
        })}
      />
      {/* Grain noise overlay */}
      <div className="noise" aria-hidden="true" />
      <Hero />
      <FlowSection />
      <FlavorScroll />
      <FormulaSection />
      <CredentialsSection />
      <Waitlist />
    </>
  );
}
