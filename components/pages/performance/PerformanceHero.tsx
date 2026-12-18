"use client";

import Image from "next/image";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { performanceHeroImage } from "@/lib/seo/images";
import { reveal } from "@/components/ui/reveal";
import { TRADEMARK_DISPLAY } from "@/lib/trademark";

const content = {
  en: {
    eyebrow: "Performance Science",
    titleA: "Your body.",
    titleB: "Unleashed.",
    body: `${TRADEMARK_DISPLAY} works at the cellular level, elevating nitric oxide production, improving oxygen delivery, and priming your muscles for peak output. No synthetic stimulants. No shortcuts.`,
    stats: [
      { value: "40%", label: "More Nitric Oxide*" },
      { value: "0", label: "Synthetic Stimulants" },
      { value: "S7®", label: "Clinically Researched" },
    ],
  },
  es: {
    eyebrow: "Ciencia del Rendimiento",
    titleA: "Tu cuerpo.",
    titleB: "Liberado.",
    body: `${TRADEMARK_DISPLAY} actúa a nivel celular, elevando la producción de óxido nítrico, mejorando el suministro de oxígeno y preparando tus músculos para el máximo rendimiento. Sin estimulantes sintéticos. Sin atajos.`,
    stats: [
      { value: "40%", label: "Más Óxido Nítrico*" },
      { value: "0", label: "Estimulantes Sintéticos" },
      { value: "S7®", label: "Clínicamente Investigado" },
    ],
  },
};

export default function PerformanceHero() {
  const lang = useLocale();
  const t = content[lang];

  return (
    <section className="relative min-h-[70vh] flex items-end pb-20 overflow-hidden pt-32">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_100%_80%_at_50%_-20%,rgba(225,10,30,0.20),transparent_65%)]" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)`,
            backgroundSize: "80px 80px",
          }}
        />
        {/* Athlete image full bleed (desktop only) */}
        <div className="absolute right-0 top-0 bottom-0 w-1/2 hidden lg:block">
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent z-10" />
          {/* Blends the bright sky into the header and the photo's bottom edge into the next section */}
          <div className="absolute inset-0 bg-gradient-to-b from-ink/50 via-transparent to-ink z-10" />
          <Image
            src={performanceHeroImage.src}
            alt={performanceHeroImage.alt[lang]}
            fill
            sizes="50vw"
            className="object-cover object-center opacity-50 brightness-90"
          />
        </div>
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-10 w-full">
        <div
          style={reveal({ y: 20, duration: 0.6 })}
          className="reveal-up text-eyebrow flex items-center gap-3 mb-6"
        >
          <span className="w-8 h-px bg-crimson" />
          {t.eyebrow}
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

        <div
          style={reveal({ y: 0, duration: 0.8, delay: 0.6 })}
          className="reveal-up mt-10 flex gap-10"
        >
          {t.stats.map((stat) => (
            <div key={stat.value}>
              <div className="text-4xl font-black tracking-tight text-white">{stat.value}</div>
              <div className="text-xs tracking-widest text-white/40 uppercase mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
