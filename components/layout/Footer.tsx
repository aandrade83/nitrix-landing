import Link from "next/link";
import { localizeHref, type Locale } from "@/lib/i18n/config";
import { TRADEMARK, trademarkText } from "@/lib/trademark";

const content = {
  en: {
    links: [
      { label: "Performance", href: "/performance" },
      { label: "Ingredients", href: "/ingredients" },
      { label: "Investors", href: "/investors" },
      { label: "Documents", href: "/documents" },
      { label: "About", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Contact", href: "mailto:management@nitricx.com" },
    ],
    home: "NitricX home",
    rights: "All rights reserved.",
  },
  es: {
    links: [
      { label: "Rendimiento", href: "/performance" },
      { label: "Ingredientes", href: "/ingredients" },
      { label: "Inversionistas", href: "/investors" },
      { label: "Documentos", href: "/documents" },
      { label: "Nosotros", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Contacto", href: "mailto:management@nitricx.com" },
    ],
    home: "Inicio de NitricX",
    rights: "Todos los derechos reservados.",
  },
};

const linkClass =
  "text-xs tracking-wide text-zinc-600 hover:text-zinc-400 transition-colors duration-200 uppercase";

export default function Footer({ lang, showDocuments = false }: { lang: Locale; showDocuments?: boolean }) {
  const year = new Date().getFullYear();
  const t = content[lang];
  const links = t.links.filter((link) => showDocuments || link.href !== "/documents");
  const tm = trademarkText[lang];

  return (
    <footer
      className="border-t border-white/5 bg-ink-soft py-12 px-6"
      aria-label="Site footer"
    >
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8">
        {/* Brand */}
        <Link
          href={localizeHref(lang, "/")}
          className="text-lg font-semibold tracking-widest text-foreground hover:text-crimson transition-colors duration-200"
          aria-label={t.home}
        >
          NITRIC<span className="text-crimson">X</span>
          {/* Trademark symbol: small and discreet, top-aligned with the cap height; inherits colour and hover. The negative right margin cancels its width, so the header and footer layout does not move */}
          <span className="relative -top-[0.85em] ml-[0.05em] -mr-[0.95em] text-[0.45em] font-medium tracking-normal">{TRADEMARK.symbol}</span>
        </Link>

        {/* Nav links */}
        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap justify-center gap-6" role="list">
            {links.map((link) => (
              <li key={link.href}>
                {link.href.startsWith("mailto:") ? (
                  // Public contact address, already published on the Investors page
                  <a href={link.href} className={linkClass}>
                    {link.label}
                  </a>
                ) : (
                  <Link href={localizeHref(lang, link.href)} className={linkClass}>
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* Legal */}
        <p className="text-xs text-zinc-600 tracking-wide">
          &copy; {year} NitricX. {t.rights}
        </p>
      </div>

      {/* Trademark notice (data in lib/trademark.ts). The application status, serial number and
          USPTO record link are shown in Credentials (home) — SEO-002 simplified this line. */}
      <p className="max-w-7xl mx-auto mt-8 text-center md:text-left text-[11px] leading-relaxed tracking-wide text-zinc-600">
        {tm.footer}
      </p>
    </footer>
  );
}
