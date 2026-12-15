import type { CSSProperties } from "react";
import Image from "next/image";
import type { Locale } from "@/lib/i18n/config";
import { formatDate, formatFileSize, languageNames, type DocumentResource } from "@/lib/documents";

const content = {
  en: {
    issuedBy: "Issued by",
    format: "Format",
    pages: "Pages",
    size: "Size",
    language: "Language",
    published: "Published",
    view: "View PDF",
    download: "Download PDF",
    open: "Open resource",
    watch: "Watch video",
    newTab: "(opens in a new tab)",
    available: (language: string) => `Document available in ${language}.`,
    types: { pdf: "PDF", video: "Video", "external-link": "External link" },
  },
  es: {
    issuedBy: "Emitido por",
    format: "Formato",
    pages: "Páginas",
    size: "Tamaño",
    language: "Idioma",
    published: "Publicado",
    view: "Ver PDF",
    download: "Descargar PDF",
    open: "Abrir recurso",
    watch: "Ver video",
    newTab: "(se abre en una pestaña nueva)",
    available: (language: string) => `Documento disponible en ${language}.`,
    types: { pdf: "PDF", video: "Video", "external-link": "Enlace externo" },
  },
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Focus ring for the links below (the .btn-* classes have none of their own)
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-crimson";

/** Opens in a new tab, with the browser's own viewer for PDFs */
const newTabProps = { target: "_blank", rel: "noopener noreferrer" } as const;

function ViewIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}

/**
 * One resource of the catalog (lib/documents.ts). Server Component: plain links, no JS.
 * PDF: the cover, the title and "View PDF" open the file in a new tab (browser viewer);
 * "Download PDF" is a separate link with the `download` attribute and a descriptive name.
 * The PDF is only requested when the visitor clicks: no iframe, no prefetch.
 */
export default function DocumentCard({ resource: r, lang, style }: { resource: DocumentResource; lang: Locale; style?: CSSProperties }) {
  const t = content[lang];
  const href = r.filePath ?? r.externalUrl!;
  const title = r.title[lang];
  const isPdf = r.resourceType === "pdf";
  const primaryLabel = isPdf ? t.view : r.resourceType === "video" ? t.watch : t.open;
  const titleId = `${r.id}-title`;

  const details: { label: string; value: string }[] = [
    { label: t.format, value: t.types[r.resourceType] },
    ...(r.pageCount ? [{ label: t.pages, value: String(r.pageCount) }] : []),
    ...(r.fileSize ? [{ label: t.size, value: formatFileSize(r.fileSize, lang) }] : []),
    { label: t.language, value: capitalize(languageNames[lang][r.language]) },
    ...(r.publishedDate ? [{ label: t.published, value: formatDate(r.publishedDate, lang) }] : []),
  ];

  return (
    <article
      id={r.id}
      aria-labelledby={titleId}
      style={style}
      className="reveal-up group glass rounded-2xl p-5 sm:p-8 flex flex-col sm:flex-row gap-6 sm:gap-10 transition-colors duration-300 hover:border-white/15"
    >
      {/* Cover: mouse/touch shortcut to the same link as the title (kept out of the tab order) */}
      <a href={href} {...newTabProps} tabIndex={-1} aria-hidden="true" className="block shrink-0 self-start w-32 sm:w-40 lg:w-48">
        {r.thumbnail ? (
          <Image
            src={r.thumbnail.src}
            width={r.thumbnail.width}
            height={r.thumbnail.height}
            alt=""
            sizes="(min-width: 1024px) 192px, (min-width: 640px) 160px, 128px"
            className="w-full h-auto rounded-lg border border-white/10 shadow-2xl shadow-black/60 transition-transform duration-500 group-hover:-translate-y-1"
          />
        ) : (
          <div className="aspect-[17/22] rounded-lg border border-white/10 bg-char flex flex-col items-center justify-center gap-3 text-white/40 transition-transform duration-500 group-hover:-translate-y-1">
            <FileIcon />
            <span className="text-[11px] tracking-[0.3em] uppercase">{t.types[r.resourceType]}</span>
          </div>
        )}
      </a>

      <div className="flex-1 min-w-0 flex flex-col">
        <h3 id={titleId} className="text-2xl md:text-3xl font-extrabold tracking-tight leading-tight text-white">
          <a href={href} {...newTabProps} className={`hover:text-crimson transition-colors duration-200 rounded-sm ${focusRing}`}>
            {title}
            <span className="sr-only"> {t.newTab}</span>
          </a>
        </h3>

        {r.issuer && (
          <p className="mt-3 text-xs tracking-widest uppercase text-white/40">
            {t.issuedBy} <span className="text-white/70">{r.issuer}</span>
          </p>
        )}

        <p className="mt-4 text-white/60 leading-relaxed max-w-2xl">{r.description[lang]}</p>

        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4">
          {details.map((d) => (
            <div key={d.label} className="border-l border-white/10 pl-4">
              <dt className="text-[11px] tracking-[0.2em] uppercase text-white/35">{d.label}</dt>
              <dd className="mt-1 text-sm font-medium text-white/80">{d.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap gap-3">
          <a href={href} {...newTabProps} className={`btn-primary justify-center ${focusRing}`}>
            <ViewIcon />
            {primaryLabel}
            <span className="sr-only">
              {" "}— {title} {t.newTab}
            </span>
          </a>
          {isPdf && r.filePath && (
            <a href={r.filePath} download={r.downloadFileName} className={`btn-ghost justify-center ${focusRing}`}>
              <DownloadIcon />
              {t.download}
              <span className="sr-only">
                {" "}— {title}
                {r.fileSize ? ` (${formatFileSize(r.fileSize, lang)})` : ""}
              </span>
            </a>
          )}
        </div>

        <p className="mt-5 text-xs tracking-wide text-white/40">{t.available(languageNames[lang][r.language])}</p>
      </div>
    </article>
  );
}
