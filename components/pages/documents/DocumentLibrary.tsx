import type { Locale } from "@/lib/i18n/config";
import type { publicCategories } from "@/lib/documents";
import { reveal } from "@/components/ui/reveal";
import DocumentCard from "./DocumentCard";

const content = {
  en: { empty: "Additional documents will be available here." },
  es: { empty: "Próximamente habrá documentación adicional disponible en esta sección." },
};

type Categories = ReturnType<typeof publicCategories>;

/**
 * Published resources grouped by category (only categories with at least one public
 * resource are passed in), or an empty state while nothing has been published yet.
 */
export default function DocumentLibrary({ lang, categories }: { lang: Locale; categories: Categories }) {
  const t = content[lang];

  return (
    <section className="relative pb-32">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10">
        <div className="divider-line mb-16" aria-hidden="true" />

        {categories.length === 0 ? (
          <div
            style={reveal({ y: 20, duration: 0.8, delay: 0.45 })}
            className="reveal-up glass rounded-2xl px-6 py-14 sm:px-12 max-w-3xl flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left"
            data-testid="documents-empty"
          >
            <span className="shrink-0 w-14 h-14 rounded-full border border-white/10 flex items-center justify-center text-crimson" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5M9 13h6M9 17h4" />
              </svg>
            </span>
            <p className="text-white/70 text-lg leading-relaxed sm:pt-3">{t.empty}</p>
          </div>
        ) : (
          <div className="space-y-20">
            {categories.map((category, ci) => (
              <section key={category.key} id={category.anchor} aria-labelledby={`${category.anchor}-heading`} className="scroll-mt-24">
                <h2
                  id={`${category.anchor}-heading`}
                  style={reveal({ y: 16, duration: 0.6, delay: 0.4 + ci * 0.1 })}
                  className="reveal-up text-eyebrow flex items-center gap-3 mb-8"
                >
                  <span className="w-8 h-px bg-crimson" aria-hidden="true" /> {category.label[lang]}
                </h2>
                <div className="grid gap-6 max-w-5xl">
                  {category.resources.map((resource, ri) => (
                    <DocumentCard
                      key={resource.id}
                      resource={resource}
                      lang={lang}
                      style={reveal({ y: 24, duration: 0.8, delay: 0.5 + ci * 0.1 + ri * 0.08 })}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
