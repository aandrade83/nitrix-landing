"use client";

import { useLocale } from "@/components/i18n/LocaleProvider";
import { reveal } from "@/components/ui/reveal";
import { TRADEMARK_DISPLAY } from "@/lib/trademark";

const content = {
  en: {
    eyebrow: "Investor Relations",
    titleA: "The next category",
    titleB: "leader is here.",
    body: `${TRADEMARK_DISPLAY} enters a $24 billion global energy drink market with a clinically differentiated, plant-powered formula, a brand with a pending U.S. trademark application, and a full retail distribution pipeline already in development.`,
    stats: [
      { value: "$24B", label: "Global Market Size" },
      { value: "10+", label: "Target Retail Chains" },
      { value: "USPTO", label: "Trademark Application Pending" },
      { value: "S7®", label: "Patented Core Ingredient" },
    ],
  },
  es: {
    eyebrow: "Relación con Inversionistas",
    titleA: "El próximo líder",
    titleB: "de la categoría ya está aquí.",
    body: `${TRADEMARK_DISPLAY} entra a un mercado global de bebidas energéticas de $24 mil millones con una fórmula a base de plantas clínicamente diferenciada, una marca con solicitud de registro en trámite en EE. UU. y una red completa de distribución minorista ya en desarrollo.`,
    stats: [
      { value: "$24B", label: "Tamaño del Mercado Global" },
      { value: "10+", label: "Cadenas Minoristas Objetivo" },
      { value: "USPTO", label: "Solicitud de Marca en Trámite" },
      { value: "S7®", label: "Ingrediente Central Patentado" },
    ],
  },
};

export default function InvestorsHero() {
  const t = content[useLocale()];

  return (
    <section className="relative min-h-[75vh] flex items-end pb-20 pt-36 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(225,10,30,0.15),transparent_65%)]" />
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-crimson/40 to-transparent" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-10 w-full">
        <div style={reveal({ y: 20, duration: 0.6 })} className="reveal-up text-eyebrow flex items-center gap-3 mb-6">
          <span className="w-8 h-px bg-crimson" /> {t.eyebrow}
        </div>

        <h1
          style={reveal({ y: 30, duration: 0.9, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] })}
          className="reveal-up text-display text-6xl md:text-8xl lg:text-[8vw] max-w-5xl"
        >
          {t.titleA}<br />
          <span className="metallic">{t.titleB}</span>
        </h1>

        <p
          style={reveal({ y: 20, duration: 0.8, delay: 0.35 })}
          className="reveal-up mt-8 max-w-2xl text-white/60 text-lg leading-relaxed"
        >
          {t.body}
        </p>

        <div
          style={reveal({ y: 0, duration: 0.8, delay: 0.6 })}
          className="reveal-up mt-12 grid grid-cols-2 md:grid-cols-4 gap-8"
        >
          {t.stats.map((stat) => (
            <div key={stat.value} className="border-l border-white/10 pl-6">
              <div className="text-3xl md:text-4xl font-black tracking-tight text-white">{stat.value}</div>
              <div className="text-xs tracking-widest text-white/40 uppercase mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
