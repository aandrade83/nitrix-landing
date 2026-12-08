import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import BlogHero from "@/components/pages/blog/BlogHero";
import { blogImages, getPosts, formatDate } from "@/lib/blog";
import { localizeHref, type Locale } from "@/lib/i18n/config";
import JsonLd from "@/components/seo/JsonLd";
import { webPageGraph } from "@/lib/seo/jsonld";
import { staticPageMetadata } from "@/lib/seo/metadata";
import { pageText } from "@/lib/seo/pages";
import { resolveLocale } from "@/lib/i18n/server";

const readArticle: Record<Locale, string> = { en: "Read article", es: "Leer artículo" };

export async function generateMetadata({ params }: PageProps<"/[lang]/blog">): Promise<Metadata> {
  return staticPageMetadata("blog", await resolveLocale(params));
}

export default async function BlogPage({ params }: PageProps<"/[lang]/blog">) {
  const lang = await resolveLocale(params);
  const posts = getPosts(lang);
  const t = pageText.blog[lang];
  const graph = webPageGraph({
    lang,
    path: "/blog",
    name: t.title,
    description: t.description,
    breadcrumbs: [
      { name: pageText.home[lang].crumb, path: "/" },
      { name: t.crumb, path: "/blog" },
    ],
    images: blogImages(),
  });

  return (
    <>
      <JsonLd data={graph} />
      <div className="noise" aria-hidden="true" />
      <BlogHero lang={lang} />

      <section className="pb-32 px-6 lg:px-10">
        <div className="max-w-[1400px] mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {posts.map((post) => (
              <Link
                key={post.slug}
                href={localizeHref(lang, `/blog/${post.slug}`)}
                className="group block rounded-2xl overflow-hidden border border-white/8 bg-white/[0.02] hover:border-crimson/30 hover:bg-white/[0.04] transition-all duration-300"
              >
                {/* Thumbnail */}
                <div className="relative aspect-[16/9] overflow-hidden">
                  <Image
                    src={post.image}
                    alt={post.imageAlt}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {/* Category badge */}
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-crimson text-white text-xs font-semibold tracking-wide">
                    {post.category}
                  </span>
                </div>

                {/* Content */}
                <div className="p-6">
                  <div className="flex items-center gap-3 text-white/30 text-xs mb-3">
                    <span>{formatDate(post.date, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.readTime}</span>
                  </div>
                  <h2 className="text-white font-bold text-lg leading-snug mb-3 group-hover:text-crimson transition-colors duration-200">
                    {post.title}
                  </h2>
                  <p className="text-white/50 text-sm leading-relaxed line-clamp-3">
                    {post.excerpt}
                  </p>
                  <span className="inline-flex items-center gap-1.5 mt-5 text-crimson text-sm font-medium">
                    {readArticle[lang]}
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                      <path d="M3 7h8M8 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
