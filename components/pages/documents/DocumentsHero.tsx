import type { Locale } from "@/lib/i18n/config";
import { reveal } from "@/components/ui/reveal";

// DOC-001 copy
const content = {
  en: {
    eyebrow: "Resource Center",
    titleA: "Documents &",
    titleB: "Resources",
    body: "Explore our corporate documentation and investor resources. Click on any document to view it or download a copy for your records.",
  },
  es: {
    eyebrow: "Centro de Recursos",
    titleA: "Documentos y",
    titleB: "Recursos",
    body: "Consulta nuestra documentación corporativa y recursos para inversionistas. Selecciona cualquier documento para visualizarlo o descargar una copia.",
  },
};

// Same background, eyebrow and display type as the other page heroes (InvestorsHero).
// CSS entrance (.reveal-up): visible from the first paint, no JavaScript needed.
export default function DocumentsHero({ lang }: { lang: Locale }) {
  const t = content[lang];

  return (
    <section className="relative pt-36 pb-16 md:pb-20 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(225,10,30,0.15),transparent_65%)]" />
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
          <span className="w-8 h-px bg-crimson" aria-hidden="true" /> {t.eyebrow}
        </div>

        <h1
          style={reveal({ y: 30, duration: 0.9, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] })}
          className="reveal-up text-display text-5xl sm:text-6xl md:text-7xl lg:text-8xl max-w-5xl"
        >
          {t.titleA}
          <br />
          <span className="metallic">{t.titleB}</span>
        </h1>

        <p
          style={reveal({ y: 20, duration: 0.8, delay: 0.35 })}
          className="reveal-up mt-8 max-w-2xl text-white/60 text-lg leading-relaxed"
        >
          {t.body}
        </p>
      </div>
    </section>
  );
}
