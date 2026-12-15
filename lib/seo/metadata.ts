import type { Metadata } from "next";
import type { Locale } from "@/lib/i18n/config";
import { BRAND, hreflangMap, localizedPath, OG_IMAGE, ogLocale } from "./site";
import { pagePath, pageText, socialText, type StaticPageKey } from "./pages";

type OgImage = { url: string; width: number; height: number; alt: string };

export interface PageSeo {
  /** Locale-less route path: "/", "/about", "/blog/why-s7-works" */
  path: string;
  lang: Locale;
  /** Document title. Gets " | NitricX" appended unless `absoluteTitle` is set. */
  title: string;
  absoluteTitle?: boolean;
  description: string;
  /** Social titles/descriptions default to the document ones */
  socialTitle?: string;
  socialDescription?: string;
  image?: OgImage;
  type?: "website" | "article";
  publishedTime?: string;
  /** Pages that must stay out of search (e.g. investors) */
  noindex?: boolean;
  /** With `noindex`: let crawlers follow the page's links ("noindex, follow"). Default: nofollow. */
  follow?: boolean;
}

const defaultImageAlt: Record<Locale, string> = {
  en: "NitricX natural performance drink — Coconut, Blue Raspberry, Black Cherry and Grape 12 oz cans",
  es: "Bebida de rendimiento natural NitricX — latas de 12 oz de Coco, Frambuesa Azul, Cereza Negra y Uva",
};

/**
 * Builds a complete, self-contained Metadata object for one localized page.
 * Next.js merges metadata shallowly, so a page that sets `openGraph` or `alternates`
 * replaces the layout's whole object — every page therefore gets all fields here
 * (self-referencing canonical, reciprocal hreflang + x-default, OG, Twitter).
 */
export function buildPageMetadata(seo: PageSeo): Metadata {
  const url = localizedPath(seo.lang, seo.path);
  const fullTitle = seo.absoluteTitle ? seo.title : `${seo.title} | ${BRAND.name}`;
  const socialTitle = seo.socialTitle ?? fullTitle;
  const socialDescription = seo.socialDescription ?? seo.description;
  const image = seo.image ?? { ...OG_IMAGE, alt: defaultImageAlt[seo.lang] };
  const otherLocale = seo.lang === "en" ? "es" : "en";

  return {
    title: { absolute: fullTitle },
    description: seo.description,
    alternates: {
      canonical: url,
      languages: hreflangMap(seo.path),
    },
    openGraph: {
      type: seo.type ?? "website",
      siteName: BRAND.name,
      url,
      locale: ogLocale[seo.lang],
      alternateLocale: [ogLocale[otherLocale]],
      title: socialTitle,
      description: socialDescription,
      images: [image],
      ...(seo.publishedTime ? { publishedTime: seo.publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: socialDescription,
      images: [{ url: image.url, alt: image.alt }],
    },
    robots: seo.noindex
      ? { index: false, follow: seo.follow === true }
      : {
          index: true,
          follow: true,
          googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
        },
  };
}

/**
 * Metadata for one of the static pages, from the approved texts in ./pages.
 * `noindex` / `follow` cover pages with their own indexing policy (Documents: "noindex, follow").
 */
export function staticPageMetadata(
  key: StaticPageKey,
  lang: Locale,
  options: { noindex?: boolean; follow?: boolean } = {}
): Metadata {
  const t = pageText[key][lang];
  const social = socialText[key]?.[lang];
  return buildPageMetadata({
    path: pagePath[key],
    lang,
    title: t.title,
    absoluteTitle: true,
    description: t.description,
    socialTitle: social?.title,
    socialDescription: social?.description,
    noindex: key === "investors" || options.noindex === true,
    follow: options.follow,
  });
}
