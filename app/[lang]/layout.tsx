import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { locales } from "@/lib/i18n/config";
import JsonLd from "@/components/seo/JsonLd";
import { siteGraph } from "@/lib/seo/jsonld";
import { staticPageMetadata } from "@/lib/seo/metadata";
import { BRAND, SITE_URL } from "@/lib/seo/site";
import { resolveLocale } from "@/lib/i18n/server";
import { showDocumentsInNavigation } from "@/lib/documents";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

// Only the locales above are valid; anything else 404s
export const dynamicParams = false;

// Site-wide defaults. Every page overrides title, description, canonical, hreflang,
// Open Graph and X card with its own values (lib/seo/metadata.ts).
export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const lang = await resolveLocale(params);
  return {
    metadataBase: new URL(SITE_URL),
    applicationName: BRAND.name,
    ...staticPageMetadata("home", lang),
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const lang = await resolveLocale(params);
  // Server-side decision (lib/documents.ts); only the boolean reaches the client Navbar
  const showDocuments = showDocumentsInNavigation();

  return (
    <html lang={lang} className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen flex flex-col bg-ink text-foreground antialiased">
        <JsonLd data={siteGraph(lang)} />
        <LocaleProvider lang={lang}>
          <Navbar showDocuments={showDocuments} />
          <main className="flex-1">{children}</main>
          <Footer lang={lang} showDocuments={showDocuments} />
        </LocaleProvider>
      </body>
    </html>
  );
}
