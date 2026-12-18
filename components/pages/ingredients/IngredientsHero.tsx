"use client";

import { useLocale } from "@/components/i18n/LocaleProvider";
import { reveal } from "@/components/ui/reveal";
import { TRADEMARK_DISPLAY } from "@/lib/trademark";

const content = {
  en: {
    eyebrow: "Full Label Transparency",
    titleA: "Nothing hidden.",
    titleB: "Everything declared.",
    body: `${TRADEMARK_DISPLAY} contains 13 carefully selected ingredients, each chosen for a specific, documented purpose. No fillers. No proprietary blend cover-ups. Every dose shown exactly as it is.`,
  },
  es: {
    eyebrow: "Transparencia Total en la Etiqueta",
    titleA: "Nada oculto.",
    titleB: "Todo declarado.",
    body: `${TRADEMARK_DISPLAY} contiene 13 ingredientes cuidadosamente seleccionados, cada uno elegido con un propósito específico y documentado. Sin rellenos. Sin mezclas patentadas que oculten nada. Cada dosis mostrada tal como es.`,
  },
};

export default function IngredientsHero() {
  const t = content[useLocale()];

  return (
    <section className="relative min-h-[60vh] flex items-end pb-20 pt-36 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(225,10,30,0.18),transparent_65%)]" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)`,
            backgroundSize: "80px 80px",
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-10 w-full">
        <div style={reveal({ y: 20, duration: 0.6 })} className="reveal-up text-eyebrow flex items-center gap-3 mb-6">
          <span className="w-8 h-px bg-crimson" /> {t.eyebrow}
        </div>
        <h1
          style={reveal({ y: 30, duration: 0.9, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] })}
          className="reveal-up text-display text-6xl md:text-8xl lg:text-[9vw] max-w-4xl"
        >
          {t.titleA}<br />
          <span className="metallic">{t.titleB}</span>
        </h1>
        <p
          style={reveal({ y: 20, duration: 0.8, delay: 0.35 })}
          className="reveal-up mt-8 max-w-xl text-white/60 text-lg leading-relaxed"
        >
          {t.body}
        </p>
      </div>
    </section>
  );
}
