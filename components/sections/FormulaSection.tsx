"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import Image from "next/image";
import { useLocale } from "@/components/i18n/LocaleProvider";

const content = {
  en: {
    plantsAlt: "The seven S7® plant ingredients: green coffee bean, green tea, turmeric, tart cherry, blueberry, broccoli and kale",
    eyebrow: "The Formula",
    titleA: "Plant-powered.",
    titleB: "Performance-forward.",
    body: "The S7® core, a clinically researched blend of seven plant-based ingredients, sits at the heart of NitricX. Supported by Magnesium Taurate, Bluava® agave, and evaporated coconut water for a clean, natural athletic profile.",
    s7: ["Green Coffee Bean", "Green Tea", "Turmeric", "Tart Cherry", "Blueberry", "Broccoli", "Kale"],
    supporting: [
      { k: "Magnesium Taurate", v: "1.12 g" },
      { k: "Bluava® Agave", v: "33.17 g" },
      { k: "Evaporated Coconut Water", v: "5.26 g" },
      { k: "L-Malic Acid", v: "0.18 g" },
      { k: "Citric Acid", v: "0.50 g" },
      { k: "S7® Blend", v: "50 mg" },
    ],
    legal: "S7® is a registered trademark of VDF FutureCeuticals, Inc. NitricX® and the X mark are trademarks of Palumbo Arosemena Holdings LLC.",
  },
  es: {
    plantsAlt: "Los siete ingredientes vegetales del S7®: grano de café verde, té verde, cúrcuma, cereza ácida, arándano, brócoli y kale",
    eyebrow: "La Fórmula",
    titleA: "Impulsada por plantas.",
    titleB: "Enfocada en rendimiento.",
    body: "El núcleo S7®, un blend clínicamente investigado de siete ingredientes vegetales, está en el corazón de NitricX. Complementado con Taurato de Magnesio, agave Bluava® y agua de coco evaporada para un perfil deportivo limpio y natural.",
    s7: ["Grano de Café Verde", "Té Verde", "Cúrcuma", "Cereza Ácida", "Arándano", "Brócoli", "Kale"],
    supporting: [
      { k: "Taurato de Magnesio", v: "1.12 g" },
      { k: "Agave Bluava®", v: "33.17 g" },
      { k: "Agua de Coco Evaporada", v: "5.26 g" },
      { k: "Ácido L-Málico", v: "0.18 g" },
      { k: "Ácido Cítrico", v: "0.50 g" },
      { k: "S7® Blend", v: "50 mg" },
    ],
    legal: "S7® es una marca registrada de VDF FutureCeuticals, Inc. NitricX® y la marca X son marcas comerciales de Palumbo Arosemena Holdings LLC.",
  },
};

export default function FormulaSection() {
  const ref = useRef<HTMLElement>(null);
  const t = content[useLocale()];
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const yCan = useTransform(scrollYProgress, [0, 1], ["8%", "-8%"]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-2, 2]);

  return (
    <section id="formula" ref={ref} className="relative py-20 md:py-32 lg:py-48 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-0 w-[500px] h-[500px] rounded-full bg-crimson/15 blur-[140px]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] rounded-full bg-white/[0.04] blur-[120px]" />
      </div>

      <div className="max-w-[1400px] mx-auto px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative">
        {/* S7® plants visual */}
        <motion.div style={{ y: yCan, rotate }} className="lg:col-span-5 flex justify-center relative">
          <div className="relative can-shadow animate-floatY">
            <Image
              src="/images/ingredients/nitricx-s7-plant-based-blend-ingredients.png"
              alt={t.plantsAlt}
              width={1187}
              height={1325}
              sizes="(max-width: 768px) 340px, 480px"
              className="w-[300px] md:w-[420px] lg:w-[480px] h-auto object-contain"
            />
            <div className="absolute -inset-10 rounded-full bg-crimson/20 blur-3xl -z-10 animate-glowPulse" />
          </div>
        </motion.div>

        {/* Copy */}
        <div className="lg:col-span-7">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.9 }}>
            <div className="text-eyebrow mb-5 flex items-center gap-3">
              <span className="w-8 h-px bg-crimson" /> {t.eyebrow}
            </div>
            <h2 className="text-display text-5xl md:text-7xl">
              {t.titleA}<br />
              <span className="metallic">{t.titleB}</span>
            </h2>
            <p className="mt-6 text-white/60 max-w-xl leading-relaxed">
              {t.body}
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8, delay: 0.2 }} className="mt-10">
            <div className="text-[11px] tracking-[0.4em] text-crimson uppercase mb-4">S7® Blend</div>
            <div className="flex flex-wrap gap-2">
              {t.s7.map((s, i) => (
                <motion.span
                  key={s}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.05 }}
                  className="glass px-4 py-2 rounded-full text-xs tracking-wide text-white/80 hover:border-crimson/50 hover:text-white transition-colors cursor-default"
                >
                  {s}
                </motion.span>
              ))}
            </div>
          </motion.div>

          <div className="mt-12 grid grid-cols-2 gap-x-6 md:gap-x-10 gap-y-5">
            {t.supporting.map((row, i) => (
              <motion.div
                key={row.k}
                initial={{ opacity: 0, x: -10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.6, delay: i * 0.06 }}
                className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-3"
              >
                <span className="text-sm text-white/65">{row.k}</span>
                <span className="font-semibold tracking-tight text-sm whitespace-nowrap">{row.v}</span>
              </motion.div>
            ))}
          </div>

          <p className="mt-10 text-xs text-white/35 max-w-md leading-relaxed">
            {t.legal}
          </p>
        </div>
      </div>
    </section>
  );
}
