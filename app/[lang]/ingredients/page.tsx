import type { Metadata } from "next";
import IngredientsHero from "@/components/pages/ingredients/IngredientsHero";
import S7BlendSection from "@/components/pages/ingredients/S7BlendSection";
import SupportingIngredients from "@/components/pages/ingredients/SupportingIngredients";
import TransparencySection from "@/components/pages/ingredients/TransparencySection";
import FlavorsSection from "@/components/sections/FlavorsSection";
import { resolveLocale } from "@/lib/i18n/server";
import JsonLd from "@/components/seo/JsonLd";
import { webPageGraph } from "@/lib/seo/jsonld";
import { staticPageMetadata } from "@/lib/seo/metadata";
import { pageText } from "@/lib/seo/pages";
import { canImage, flavorKeys } from "@/lib/seo/images";

export async function generateMetadata({ params }: PageProps<"/[lang]/ingredients">): Promise<Metadata> {
  return staticPageMetadata("ingredients", await resolveLocale(params));
}

export default async function IngredientsPage({ params }: PageProps<"/[lang]/ingredients">) {
  const lang = await resolveLocale(params);
  const t = pageText.ingredients[lang];
  const graph = webPageGraph({
    lang,
    path: "/ingredients",
    name: t.title,
    description: t.description,
    breadcrumbs: [
      { name: pageText.home[lang].crumb, path: "/" },
      { name: t.crumb, path: "/ingredients" },
    ],
    images: flavorKeys.map((f) => canImage(f, "plain")),
  });
  return (
    <>
      <JsonLd data={graph} />
      <div className="noise" aria-hidden="true" />
      <IngredientsHero />
      <S7BlendSection />
      <FlavorsSection />
      <SupportingIngredients />
      <TransparencySection />
    </>
  );
}
