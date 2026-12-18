import type { Locale } from "@/lib/i18n/config";
import { absoluteUrl, BRAND, localizedPath, SITE_URL } from "./site";
import { FOUNDER, LEGAL_ENTITY } from "./entities";
import { brandLogo, canImage, flavorKeys, founderImage, flavorNames, type FlavorKey, type SiteImage } from "./images";

// Stable entity identifiers. They never change, so every page (and future
// pages) point at the same Organization / WebSite / Brand nodes.
export const IDS = {
  organization: `${SITE_URL}/#organization`,
  website: `${SITE_URL}/#website`,
  brand: `${SITE_URL}/#brand`,
  founder: `${SITE_URL}/#founder`,
  // SEO-002: the LLC that filed the NITRICX trademark application (lib/seo/entities.ts)
  legalEntity: `${SITE_URL}/#legal-entity`,
  logo: `${SITE_URL}/#logo`,
} as const;

const inLanguage: Record<Locale, string> = { en: "en-US", es: "es" };

type Json = Record<string, unknown>;

// Serialize safely for a <script> tag (no "</script>" breakouts)
export function serializeJsonLd(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Optional properties are emitted only when they hold confirmed values (no empty arrays)
const listProp = (key: string, values: readonly string[]): Json => (values.length ? { [key]: [...values] } : {});

/**
 * Site-wide graph: the NitricX organization/brand, the website, the founder and the legal
 * entity that applied for the NITRICX trademark. Only facts visible on the site are used
 * (the footer on every page names the trademark owner; About names the founder and the LLC).
 * Logo: the official badge (approved).
 *
 * Entity model (SEO-002):
 *   - #organization (NitricX, publisher of the site): brand → #brand, founder → #founder
 *   - #legal-entity (Palumbo Arosemena Holdings LLC): brand → #brand, founder → #founder
 *   - #founder (Person): worksFor → #legal-entity
 * Deliberately omitted until verified and approved: social profiles (sameAs), addresses,
 * corporate ownership between the two organizations (parentOrganization / subOrganization).
 */
export function siteGraph(lang: Locale): Json {
  const description =
    lang === "es"
      ? "NitricX es una bebida de rendimiento natural a base de plantas, creada en torno al S7® Blend. Latas slim de 12 oz en cuatro sabores."
      : "NitricX is a plant-powered natural performance drink built around the S7® Blend. 12 oz slim cans in four flavors.";

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": IDS.organization,
        name: BRAND.name,
        alternateName: [...BRAND.alternateNames],
        url: `${SITE_URL}/`,
        description,
        logo: {
          "@type": "ImageObject",
          "@id": IDS.logo,
          url: absoluteUrl(brandLogo.src),
          contentUrl: absoluteUrl(brandLogo.src),
          width: brandLogo.width,
          height: brandLogo.height,
          caption: brandLogo.alt[lang],
        },
        image: absoluteUrl("/og-image.jpg"),
        brand: { "@id": IDS.brand },
        founder: { "@id": IDS.founder },
      },
      {
        "@type": "Brand",
        "@id": IDS.brand,
        name: BRAND.name,
        alternateName: [...BRAND.alternateNames],
        url: `${SITE_URL}/`,
        logo: { "@id": IDS.logo },
        image: absoluteUrl("/og-image.jpg"),
      },
      {
        "@type": "Person",
        "@id": IDS.founder,
        name: FOUNDER.name,
        ...listProp("alternateName", FOUNDER.alternateNames),
        jobTitle: FOUNDER.jobTitle[lang],
        url: absoluteUrl(localizedPath(lang, "/about")),
        image: absoluteUrl(founderImage.src),
        worksFor: { "@id": IDS.legalEntity },
        ...listProp("sameAs", FOUNDER.sameAs),
      },
      {
        // Legal entity, kept apart from the commercial brand. `brand` = the brand it maintains
        // (it applied for the NITRICX mark). No address: Wyoming is where it is organized,
        // not a place of business, and no operating address has been confirmed for publication.
        "@type": "Organization",
        "@id": IDS.legalEntity,
        name: LEGAL_ENTITY.legalName,
        legalName: LEGAL_ENTITY.legalName,
        description: LEGAL_ENTITY.description[lang],
        brand: { "@id": IDS.brand },
        founder: { "@id": IDS.founder },
        ...listProp("sameAs", LEGAL_ENTITY.sameAs),
      },
      {
        "@type": "WebSite",
        "@id": IDS.website,
        name: BRAND.name,
        alternateName: [...BRAND.alternateNames],
        url: `${SITE_URL}/`,
        inLanguage: ["en-US", "es"],
        publisher: { "@id": IDS.organization },
      },
    ],
  };
}

export function imageObject(img: SiteImage, lang: Locale, pagePath: string): Json {
  return {
    "@type": "ImageObject",
    contentUrl: absoluteUrl(img.src),
    url: absoluteUrl(img.src),
    width: img.width,
    height: img.height,
    caption: img.alt[lang],
    name: img.alt[lang],
    inLanguage: inLanguage[lang],
    // The founder portrait depicts the Person; its photographer is not known, so no creator
    ...(img.category === "founder" ? { about: { "@id": IDS.founder } } : { creator: { "@id": IDS.organization } }),
    isPartOf: { "@id": `${absoluteUrl(localizedPath(lang, pagePath))}#webpage` },
  };
}

type Ref = { "@id": string };

/** WebPage node for a localized route, with optional breadcrumbs and primary images */
export function webPageGraph(opts: {
  lang: Locale;
  path: string;
  name: string;
  description: string;
  /** schema.org WebPage subtype (About: "AboutPage"). Default "WebPage". */
  type?: "WebPage" | "AboutPage";
  /** What the page is about. Default: the NitricX brand. */
  about?: Ref | Ref[];
  /** Primary entity described on the page */
  mainEntity?: Ref;
  /** Other entities named on the page */
  mentions?: Ref[];
  breadcrumbs?: { name: string; path: string }[];
  images?: SiteImage[];
  extra?: Json[];
}): Json {
  const pageUrl = absoluteUrl(localizedPath(opts.lang, opts.path));
  const graph: Json[] = [
    {
      "@type": opts.type ?? "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: opts.name,
      description: opts.description,
      inLanguage: inLanguage[opts.lang],
      isPartOf: { "@id": IDS.website },
      about: opts.about ?? { "@id": IDS.brand },
      ...(opts.mainEntity ? { mainEntity: opts.mainEntity } : {}),
      ...(opts.mentions?.length ? { mentions: opts.mentions } : {}),
      ...(opts.images?.length ? { primaryImageOfPage: { "@id": `${absoluteUrl(opts.images[0].src)}` } } : {}),
      ...(opts.breadcrumbs ? { breadcrumb: { "@id": `${pageUrl}#breadcrumb` } } : {}),
    },
  ];

  if (opts.breadcrumbs) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: opts.breadcrumbs.map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.name,
        item: absoluteUrl(localizedPath(opts.lang, b.path)),
      })),
    });
  }

  for (const img of opts.images ?? []) {
    graph.push({ ...imageObject(img, opts.lang, opts.path), "@id": absoluteUrl(img.src) });
  }

  graph.push(...(opts.extra ?? []));
  return { "@context": "https://schema.org", "@graph": graph };
}

export function blogPostingNode(opts: {
  lang: Locale;
  slug: string;
  headline: string;
  description: string;
  datePublished: string;
  image: SiteImage;
}): Json {
  const url = absoluteUrl(localizedPath(opts.lang, `/blog/${opts.slug}`));
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    headline: opts.headline,
    description: opts.description,
    inLanguage: inLanguage[opts.lang],
    datePublished: opts.datePublished,
    image: [absoluteUrl(opts.image.src)],
    author: { "@id": IDS.organization },
    publisher: { "@id": IDS.organization },
    about: { "@id": IDS.brand },
  };
}

// Taglines shown next to each can in the home page flavor section (FlavorScroll)
const flavorTaglines: Record<FlavorKey, Record<Locale, string>> = {
  coconut: { en: "Natural energy. Tropical mindset.", es: "Energía natural. Mentalidad tropical." },
  "blue-raspberry": { en: "Bold flavor. Clean activation.", es: "Sabor intenso. Activación limpia." },
  "black-cherry": { en: "Rich flavor. Real performance.", es: "Sabor profundo. Rendimiento real." },
  grape: { en: "Smooth energy. Elevated focus.", es: "Energía suave. Enfoque elevado." },
};

const canCopy: Record<Locale, string> = {
  en: "12 oz slim can. Carbonated. No artificial dyes. No synthetic caffeine. Evaporated coconut water. Bluava® agave. The S7® Blend.",
  es: "Lata slim de 12 oz. Carbonatada. Sin colorantes artificiales. Sin cafeína sintética. Agua de coco evaporada. Agave Bluava®. El S7® Blend.",
};

export const productId = (flavor: FlavorKey) => `${SITE_URL}/#product-${flavor}`;

/**
 * One Product per approved flavor. Deliberately no offers, price, availability, GTIN,
 * review or rating: none is published on the site, and inventing them is against
 * Google's guidelines. Without one of offers/review/aggregateRating the items are not
 * eligible for Google's product rich results (Search Console lists them as such); they
 * are kept because the node ties the official can images and flavors to the brand.
 * Add `offers` here once price and availability are approved and published on the page.
 */
export function productNode(flavor: FlavorKey, lang: Locale): Json {
  const label = canImage(flavor, "label");
  const plain = canImage(flavor, "plain");
  return {
    "@type": "Product",
    "@id": productId(flavor),
    name: `NitricX ${flavorNames[flavor][lang]}`,
    description: `${flavorTaglines[flavor][lang]} ${canCopy[lang]}`,
    brand: { "@id": IDS.brand },
    image: [absoluteUrl(label.src), absoluteUrl(plain.src)],
    size: "12 oz",
    // No inLanguage: it is a CreativeWork property, not valid on Product (schema.org)
  };
}

export function allProductNodes(lang: Locale): Json[] {
  return flavorKeys.map((f) => productNode(f, lang));
}
