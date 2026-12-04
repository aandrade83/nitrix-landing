import type { Locale } from "@/lib/i18n/config";

export type ImageCategory = "product" | "ingredients" | "founder" | "lifestyle" | "brand" | "blog" | "social";

export interface SiteImage {
  src: string;
  width: number;
  height: number;
  category: ImageCategory;
  /** Locale-less routes where the image is rendered with an <img> element */
  pages: string[];
  alt: Record<Locale, string>;
}

export type FlavorKey = "coconut" | "blue-raspberry" | "black-cherry" | "grape";

export const flavorNames: Record<FlavorKey, Record<Locale, string>> = {
  coconut: { en: "Coconut", es: "Coco" },
  "blue-raspberry": { en: "Blue Raspberry", es: "Frambuesa Azul" },
  "black-cherry": { en: "Black Cherry", es: "Cereza Negra" },
  grape: { en: "Grape", es: "Uva" },
};

// Official 12 oz can renders — the "flavor label" variant is shown on the home page,
// the plain can on the ingredients page.
const canDims: Record<FlavorKey, { label: [number, number]; plain: [number, number] }> = {
  coconut: { label: [1067, 1376], plain: [1024, 1536] },
  "blue-raspberry": { label: [967, 1359], plain: [1024, 1536] },
  "black-cherry": { label: [1010, 1375], plain: [1024, 1536] },
  grape: { label: [1035, 1371], plain: [1024, 1536] },
};

export function canImage(flavor: FlavorKey, variant: "label" | "plain"): SiteImage {
  const [width, height] = canDims[flavor][variant];
  const n = flavorNames[flavor];
  const suffix = variant === "label" ? "-flavor-label" : "";
  return {
    src: `/images/products/nitricx-${flavor}-12-oz-can${suffix}.png`,
    width,
    height,
    category: "product",
    pages: [variant === "label" ? "/" : "/ingredients"],
    alt: {
      en: `NitricX ${n.en} natural performance drink, 12 oz can`,
      es: `Bebida de rendimiento natural NitricX sabor ${n.es}, lata de 12 oz`,
    },
  };
}

export const flavorKeys: FlavorKey[] = ["coconut", "blue-raspberry", "black-cherry", "grape"];

export const performanceCan: SiteImage = {
  src: "/images/products/nitricx-performance-drink-12-oz-can.png",
  width: 1122,
  height: 1402,
  category: "product",
  pages: ["/performance"],
  alt: {
    en: "NitricX 12 oz can — carbonated, no artificial dyes, no synthetic caffeine, with evaporated coconut water, Bluava® agave and the S7® Blend",
    es: "Lata NitricX de 12 oz — carbonatada, sin colorantes artificiales, sin cafeína sintética, con agua de coco evaporada, agave Bluava® y el S7® Blend",
  },
};

export const s7BlendImage: SiteImage = {
  src: "/images/ingredients/nitricx-s7-plant-based-blend-ingredients.png",
  width: 1187,
  height: 1325,
  category: "ingredients",
  pages: ["/"],
  alt: {
    // Same text as the visible ALT in FormulaSection
    en: "The seven S7® plant ingredients: green coffee bean, green tea, turmeric, tart cherry, blueberry, broccoli and kale",
    es: "Los siete ingredientes vegetales del S7®: grano de café verde, té verde, cúrcuma, cereza ácida, arándano, brócoli y kale",
  },
};

export const founderImage: SiteImage = {
  src: "/images/about/giovanni-carlo-palumbo-founder-nitricx.png",
  width: 1122,
  height: 1402,
  category: "founder",
  pages: ["/about"],
  alt: {
    en: "Giovanni Carlo Palumbo — Founder and Principal, NitricX",
    es: "Giovanni Carlo Palumbo — Fundador y Director, NitricX",
  },
};

// Frame at 7 s of the brand video (public/video.mp4), approved for the Performance hero:
// endurance and road cycling rather than a gym-only image. Shown on desktop (≥ 1024 px).
export const performanceHeroImage: SiteImage = {
  src: "/images/performance/nitricx-endurance-cyclist-mountain-road.jpg",
  width: 1280,
  height: 720,
  category: "lifestyle",
  pages: ["/performance"],
  alt: {
    en: "Endurance cyclist riding a road bike along a mountain road",
    es: "Ciclista de resistencia en bicicleta de ruta por una carretera de montaña",
  },
};

// Official badge, extracted unchanged from the can flavor labels (docs/audits/brand-proposals).
// Used for Organization.logo; not a content image, so it is not in the image sitemap.
// To be regenerated from the designer's vector file when it is available.
export const brandLogo: SiteImage = {
  src: "/images/brand/nitricx-logo.png",
  width: 239,
  height: 239,
  category: "brand",
  pages: [],
  alt: { en: "NitricX logo", es: "Logotipo de NitricX" },
};

/** Every image that should be discoverable in Google Images, with the pages it appears on. */
export function indexableImages(blogImages: SiteImage[]): SiteImage[] {
  return [
    ...flavorKeys.map((f) => canImage(f, "label")),
    ...flavorKeys.map((f) => canImage(f, "plain")),
    performanceCan,
    performanceHeroImage,
    s7BlendImage,
    founderImage,
    ...blogImages,
  ];
}
