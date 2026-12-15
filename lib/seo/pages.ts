import type { Locale } from "@/lib/i18n/config";

// Per-page, per-language document metadata. Every text below comes from copy that was
// already approved on the site (previous titles, descriptions and Open Graph titles);
// the changes are structural: one brand mention per title, unique titles per page.
export type StaticPageKey = "home" | "performance" | "ingredients" | "about" | "blog" | "investors" | "documents";

export interface PageText {
  /** Full document title (used as-is, no template) */
  title: string;
  description: string;
  /** Short label for breadcrumbs */
  crumb: string;
}

export const pageText: Record<StaticPageKey, Record<Locale, PageText>> = {
  home: {
    en: {
      title: "NitricX™ — Premium Natural Performance Drink",
      description:
        "NitricX is a premium plant-powered pre-workout drink engineered for peak athletic performance. Built on the clinically researched S7® Blend. No synthetic stimulants.",
      crumb: "Home",
    },
    es: {
      title: "NitricX™ — Bebida Premium de Rendimiento Natural",
      description:
        "NitricX es una bebida pre-entreno premium a base de plantas, diseñada para el máximo rendimiento deportivo. Creada sobre el S7® Blend, clínicamente investigado. Sin estimulantes sintéticos.",
      crumb: "Inicio",
    },
  },
  performance: {
    en: {
      title: "Performance — Engineered for Elite Athletes | NitricX",
      description:
        "Discover how NitricX elevates athletic performance through elevated nitric oxide production, clean energy, and faster recovery. Powered by the S7® Blend.",
      crumb: "Performance",
    },
    es: {
      title: "Rendimiento — Diseñada para Atletas de Élite | NitricX",
      description:
        "Descubre cómo NitricX eleva el rendimiento deportivo mediante una mayor producción de óxido nítrico, energía limpia y una recuperación más rápida. Impulsada por el S7® Blend.",
      crumb: "Rendimiento",
    },
  },
  ingredients: {
    en: {
      title: "Ingredients — The S7® Blend & Full Formula | NitricX",
      description:
        "Full label transparency. Every ingredient in NitricX disclosed with exact doses. S7® Blend: 7 plant-based ingredients clinically proven to increase nitric oxide by 40%.",
      crumb: "Ingredients",
    },
    es: {
      title: "Ingredientes — El S7® Blend y la Fórmula Completa | NitricX",
      description:
        "Transparencia total en la etiqueta. Cada ingrediente de NitricX declarado con su dosis exacta. S7® Blend: 7 ingredientes vegetales clínicamente probados para aumentar el óxido nítrico en un 40%.",
      crumb: "Ingredientes",
    },
  },
  about: {
    en: {
      title: "About NitricX — The Mastermind Behind the Formula",
      description:
        "NitricX was born from 25 years of expertise in business development, product innovation, and institutional strategy. Meet the founder behind the formula.",
      crumb: "About",
    },
    es: {
      title: "Sobre NitricX — La Mente Maestra Detrás de la Fórmula",
      description:
        "NitricX nació de 25 años de experiencia en desarrollo de negocios, innovación de productos y estrategia institucional. Conoce al fundador detrás de la fórmula.",
      crumb: "Nosotros",
    },
  },
  blog: {
    en: {
      title: "NitricX Blog — Science. Performance. No Fluff.",
      description:
        "Science-backed deep dives into the ingredients, mechanisms, and research behind NitricX. Understand what you put in your body.",
      crumb: "Blog",
    },
    es: {
      title: "Blog NitricX — Ciencia. Rendimiento. Sin Relleno.",
      description:
        "Análisis respaldados por la ciencia sobre los ingredientes, mecanismos e investigación detrás de NitricX. Entiende lo que pones en tu cuerpo.",
      crumb: "Blog",
    },
  },
  investors: {
    en: {
      title: "Investor Relations | NitricX",
      description:
        "NitricX is a premium plant-powered performance drink targeting the $24B global energy drink market. Pending U.S. trademark application, industry partnerships, and full retail distribution pipeline.",
      crumb: "Investors",
    },
    es: {
      title: "Relación con Inversionistas | NitricX",
      description:
        "NitricX es una bebida premium de rendimiento a base de plantas enfocada en el mercado global de bebidas energéticas de $24B. Solicitud de marca en trámite en EE. UU., alianzas en la industria y una red completa de distribución minorista.",
      crumb: "Inversionistas",
    },
  },
  // DOC-001: texts specified in the Documents & Resources ticket
  documents: {
    en: {
      title: "Documents & Resources | NitricX",
      description:
        "Explore our corporate documentation and investor resources. Click on any document to view it or download a copy for your records.",
      crumb: "Documents",
    },
    es: {
      title: "Documentos y Recursos | NitricX",
      description:
        "Consulta nuestra documentación corporativa y recursos para inversionistas. Selecciona cualquier documento para visualizarlo o descargar una copia.",
      crumb: "Documentos",
    },
  },
};

// Open Graph / X titles + descriptions that were already approved and differ from the document ones
export const socialText: Partial<Record<StaticPageKey, Record<Locale, { title: string; description: string }>>> = {
  home: {
    en: {
      title: "NitricX™ — Premium Natural Performance Drink",
      description: "Plant-powered pre-workout engineered for peak athletic performance. Powered by the S7® Blend.",
    },
    es: {
      title: "NitricX™ — Bebida Premium de Rendimiento Natural",
      description: "Pre-entreno a base de plantas diseñado para el máximo rendimiento deportivo. Impulsado por el S7® Blend.",
    },
  },
  performance: {
    en: {
      title: "NitricX Performance — Plant-Powered Athletic Edge",
      description: "Clinically researched S7® Blend. 40% more nitric oxide. Zero synthetic stimulants.",
    },
    es: {
      title: "Rendimiento NitricX — La Ventaja Deportiva a Base de Plantas",
      description: "S7® Blend clínicamente investigado. 40% más óxido nítrico. Cero estimulantes sintéticos.",
    },
  },
  ingredients: {
    en: {
      title: "NitricX Ingredients — S7® Blend & Full Formula",
      description: "Seven plants. Six supporting ingredients. One premium pre-workout formula with zero synthetic fillers.",
    },
    es: {
      title: "Ingredientes NitricX — S7® Blend y Fórmula Completa",
      description: "Siete plantas. Seis ingredientes de apoyo. Una fórmula pre-entreno premium sin rellenos sintéticos.",
    },
  },
  about: {
    en: {
      title: "About NitricX — The Mastermind Behind the Formula",
      description: "25 years of global business expertise. One vision: a performance drink that actually works.",
    },
    es: {
      title: "Sobre NitricX — La Mente Maestra Detrás de la Fórmula",
      description: "25 años de experiencia empresarial global. Una visión: una bebida de rendimiento que realmente funciona.",
    },
  },
  blog: {
    en: {
      title: "NitricX Blog — Science. Performance. No Fluff.",
      description: "Deep dives into the ingredients, mechanisms, and research behind NitricX.",
    },
    es: {
      title: "Blog NitricX — Ciencia. Rendimiento. Sin Relleno.",
      description: "Análisis a fondo de los ingredientes, mecanismos e investigación detrás de NitricX.",
    },
  },
};

export const pagePath: Record<StaticPageKey, string> = {
  home: "/",
  performance: "/performance",
  ingredients: "/ingredients",
  about: "/about",
  blog: "/blog",
  investors: "/investors",
  documents: "/documents",
};
