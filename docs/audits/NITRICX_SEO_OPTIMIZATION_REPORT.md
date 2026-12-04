# NitricX — Informe de optimización SEO integral

| | |
|---|---|
| **Fecha** | 2026-12-04 |
| **Rama** | `feat/seo-optimization` (desde `main` @ `29d318b`) |
| **Estado** | Implementado y validado en local, más el hito de consolidación del 2026-12-04 (§17) con las decisiones aplicadas (§17.10), y la infraestructura Docker versionada (§18). En el PR #3, **sin merge ni deploy** |
| **Sitio** | https://www.nitricx.com (Next.js standalone en Docker Compose sobre AWS EC2, detrás de nginx) |
| **Documentos anexos** | [`GOOGLE_SEARCH_CONSOLE_GUIDE.md`](GOOGLE_SEARCH_CONSOLE_GUIDE.md) · [`nginx-seo-proposal.conf`](nginx-seo-proposal.conf) · [`screenshots/`](screenshots/) · [`brand-proposals/`](brand-proposals/) · [`WAITLIST_AUDIT.md`](WAITLIST_AUDIT.md) · [`DEPLOY_RUNBOOK.md`](DEPLOY_RUNBOOK.md) · [`../../tests/README.md`](../../tests/README.md) |

---

## 1. Resumen ejecutivo

Google no tenía casi nada con qué entender el sitio actual:
- `robots.txt`, `sitemap.xml` y la imagen de previsualización social (`og-image.jpg`) devolvían **404**.
- No había **ningún dato estructurado**.
- El favicon era el **logo de Vercel**.
- Las URLs del antiguo sitio Wix de *Palumbo Corporate Strategies* (`/services`, `/projects`, `/service-page/…`) se redirigían con un 307 temporal a rutas `/en/...` que terminaban en 404.
- Las latas, el activo más importante para Google Imágenes, se servían como PNG de ~2 MB con nombres sin significado (`black.png`, `coco.png`) y textos ALT genéricos.

**Qué se hizo** (todo en código de la aplicación, sin cambios visuales):

1. **Sitemaps**: `sitemap.xml` (14 URLs EN/ES con hreflang) e `image-sitemap.xml` (14 imágenes oficiales, 32 entradas, incluida la foto de Performance del hito final), generados de forma automática.
2. **robots.txt**: permite todo el rastreo y declara ambos sitemaps.
3. **Metadata por página e idioma**:
   - title único, sin la marca duplicada
   - canonical autorreferencial
   - hreflang `en`/`es`/`x-default` recíproco
   - Open Graph y X Card con una imagen real
   - `max-image-preview:large`
4. **Entidad de marca en JSON-LD**: Organization, Brand, WebSite y Person (fundador) con identificadores estables, más Product por sabor, ImageObject, BreadcrumbList y BlogPosting. **Sin datos inventados.**
5. **Limpieza de Wix**:
   - las URLs antiguas responden **410 Gone**, sin redirigir a la Home
   - se eliminó la foto de stock de Wix que seguía publicada
   - `nitricx.com` se consolida en `www.nitricx.com` con un 308
6. **Imágenes**:
   - 13 archivos renombrados de forma descriptiva, con **redirección 308 desde las URLs antiguas**
   - ALT localizados por idioma
   - las latas de Ingredientes y Performance pasan por el optimizador de Next (WebP/AVIF), igual que el resto de imágenes del sitio
   - caché de 1 día para `public/`

**Validado con evidencia**:
- De las **28 capturas** (14 rutas × 2 viewports: desktop 1440 px y mobile 390 px; la lista exacta de rutas está en §10.1), **20 son idénticas píxel a píxel** a las de `main`. Las 8 de Ingredientes y Performance solo difieren en la recodificación WebP de las dos imágenes optimizadas (0,11–0,45 % de los píxeles, imperceptible, con el mismo tamaño y posición).
- El video, el Flow Experience, el FlavorScroll, el menú mobile y el cambio de idioma funcionan igual que antes.
- Las 14 URLs y las 14 imágenes de los sitemaps responden 200 y aparecen en el HTML del servidor.
- El build pasa y el lint no tiene errores nuevos.

**Lo que no se pudo resolver sin una decisión del negocio** (ver §11):
- **No existe un archivo de logo oficial.** El favicon actual es el de Vercel.
- **Falta la foto del hero de Performance** (`IMG_3188_edited.jpg`). No está en el repositorio, ni en el disco, ni en producción.
- El enlace del footer **«Contact» apunta a una página inexistente**.
- La propuesta de nginx (apex → www) y todos los pasos de Search Console requieren acceso y autorización.

---

## 2. Estado inicial (auditoría, Fase 1)

### 2.1 Stack y renderizado

| Aspecto | Hallazgo |
|---|---|
| Framework | Next.js **16.2.6** (App Router), React 19.2.4, Tailwind 4, framer-motion 12 |
| Renderizado | **SSG**: todas las páginas se prerenderizan (`generateStaticParams`). Googlebot recibe el HTML completo sin ejecutar JS. ✔ |
| Idiomas | `/en/*` y `/es/*`. `proxy.ts` (equivalente a middleware) redirige las rutas sin idioma según la cookie o `Accept-Language` (307) |
| Hosting | Next.js detrás de **nginx** en AWS (cabecera `Server: nginx`, `x-nextjs-cache: HIT`). Verificado después (§18): **Docker Compose** en EC2, Next.js standalone en `127.0.0.1:3001` |
| Restos de otros entornos | `vercel.json` y la rama remota `deploy/vercel` (no son públicos), los SVG de plantilla de create-next-app en `public/` (incluido `vercel.svg`) y el **favicon de Vercel** |
| Tests | No hay tests automatizados en el proyecto. Lint con 6 errores previos (apóstrofes sin escapar en 2 artículos) |

### 2.2 Respuestas HTTP en producción (Googlebot UA, 2026-12-04)

| URL | Respuesta | Valoración |
|---|---|---|
| `http://nitricx.com/` | 301 → `https://nitricx.com/` → 307 → `https://nitricx.com/en` | ✘ el apex sirve el sitio completo (host duplicado) |
| `http://www.nitricx.com/` | 301 → `https://www.nitricx.com/` → 307 → `/en` | ✔ |
| `https://www.nitricx.com/en`, `/es` | 200 | ✔ |
| `/robots.txt` | **404** | ✘ |
| `/sitemap.xml` | **404** | ✘ |
| `/og-image.jpg` (usada en todas las páginas) | **404** | ✘ las previsualizaciones sociales no tenían imagen |
| `/services`, `/projects`, `/contact`, `/blank` | 307 → `/en/services`… → **404** | ⚠ dos saltos y una redirección temporal |
| `/about` | 307 → `/en/about` (200) | ✔ es una ruta válida del sitio actual |
| `/images/IMG_3188_edited.jpg` | **404** | ✘ imagen visible rota en Performance |
| `/en/investors` | 200 con `noindex`, **canonical → `/en`** | ✘ canonical incorrecto |

**Dominio canónico elegido: `https://www.nitricx.com`.** Es la variante a la que ya convergían las redirecciones de `www`, la que usaba `metadataBase` y la que aparece en las capturas de Wayback.

### 2.3 Rastro del sitio Wix (Wayback Machine, índice CDX)

| URL histórica (capturada 2026-06/07 con 200) | Contenido |
|---|---|
| `/home`, `/about`, `/services`, `/projects`, `/s-projects-basic` | Páginas corporativas de Palumbo Corporate Strategies |
| `/service-page/business-consultation`, `/service-page/strategy-consulting` | Fichas de servicio de consultoría (Wix Bookings) |
| `/tools-and-tips`, `/privacy-policie` | Blog y legal de Wix |
| `/profile/kromerom7/profile` | Perfil de miembro de Wix |

En el código y en `public/` quedaba `images/11062b_f6bec34858fa456ab712aa4018880375~mv2.jpg`: **una foto de stock de Wix** (un edificio corporativo), sin uso y accesible públicamente.

### 2.4 Presencia en buscadores

Una búsqueda web genérica de `site:nitricx.com` y «Nitricx» (herramienta de búsqueda del entorno, **no** Google directamente) no devolvió ninguna página de nitricx.com. Los resultados eran de marcas parecidas: Nytricx Inc., BSN Nitrix y Nitryx. Esto se interpreta como un **indicio** de baja presencia y de riesgo de confusión de marca, no como una medición de Google. La situación real del índice se medirá en Search Console (guía anexa, §6–7).

### 2.5 Metadata y contenido (HTML del servidor de `main`)

Extraído con el mismo script que la validación final (`seo-check`):

| Problema | Páginas afectadas |
|---|---|
| hreflang sin `x-default` | 16/16 |
| Marca duplicada en el `<title>` («About — NitricX \| NitricX») | 9/16 |
| Title duplicado entre idiomas («Blog — NitricX \| NitricX» en `/en/blog` y `/es/blog`) | 2 |
| `og:url` ausente | 16/16 |
| `og:image` → 404 | 16/16 |
| Dimensiones OG incorrectas en los artículos (declaraba 1200×630; la imagen real mide 1672×941) | 4 |
| `/investors`: canonical y hreflang apuntando a la Home | 2 |
| JSON-LD | **0 nodos** en todo el sitio |
| `<meta name="keywords">` con «natural energy drink» (Google lo ignora y además contradice el posicionamiento) | 16/16 |
| H1 único por página | ✔ 16/16 |
| `<html lang>` correcto | ✔ 16/16 |

### 2.6 Inventario de imágenes (estado inicial)

| Categoría | Archivos (originales) | Peso | Uso |
|---|---|---|---|
| **Latas 12 oz con etiqueta de sabor** (Home, FlavorScroll) | `flavors/coconut.png`, `flavors/blueberry.png`, `flavors/black.png`, `flavors/grape.png` | 1,6–1,9 MB c/u | `next/image` |
| **Latas 12 oz** (Ingredientes, FlavorsSection) | `coco.png`, `blue.png`, `black.png`, `grape.png` | 1,7–2,4 MB c/u | `<img>` **sin optimizar** |
| **Lata en contexto** (Performance) | `performance.png` | 2,0 MB | `<img>` sin optimizar |
| **Ingredientes S7®** | `plants.png` | 2,5 MB | `next/image` |
| **Fundador** | `ceo.png` | 2,0 MB | `next/image` |
| **Blog** | `s7_works.png`, `market_berverage.png` | 1,7–1,9 MB | `next/image` |
| **Decorativas** (emojis del Flow Experience) | `flow/*.png` (256 px) | 26–46 KB | `<img>` con ALT vacío ✔ |
| **Rota** | `IMG_3188_edited.jpg` (hero de Performance) | — | 404 |
| **Sin uso, públicas** | `ceo1.png`, `tree_cans.png`, `IMG_0541-1_JPG.jpg`, `IMG_4552-2_JPG.jpg`, `PHOTO-2026-04-10…jpg`, 6 `Screenshot … .png`, 12 `vt(n).webp`, `transparent.png`, `google_maps_pin_icon.png`, `video_old.mp4` (24 MB), `final.mp4` | — | ninguno |
| **Wix / plantilla** | `11062b_…~mv2.jpg`, `vercel.svg`, `next.svg`, `file.svg`, `globe.svg`, `window.svg` | — | ninguno |

El logo de la cabecera es **texto HTML** (`NITRIC<span>X</span>`). **No existe ningún archivo de logo** en el repositorio, en `source/` ni en el disco.

---

## 3. Hallazgos por severidad

| # | Severidad | Hallazgo | Causa verificada | Estado |
|---|---|---|---|---|
| 1 | **Crítica** | `robots.txt` y `sitemap.xml` daban 404 | No existían `app/robots.ts` ni `app/sitemap.ts` | ✅ Resuelto |
| 2 | **Crítica** | Las URLs de Wix (consultoría) terminaban en 404 tras un 307 temporal, sin una señal clara de baja | `proxy.ts` anteponía `/en` a **cualquier** ruta desconocida | ✅ 410 directo |
| 3 | **Crítica** | No había datos estructurados ni entidad de marca | No se había implementado | ✅ Resuelto (sin logo, ver #9) |
| 4 | **Alta** | `og-image.jpg` daba 404 en todas las páginas | El archivo nunca se creó | ✅ Creado a partir de las latas oficiales |
| 5 | **Alta** | El apex `nitricx.com` servía el sitio completo (host duplicado) | nginx redirige `http→https` pero no `apex→www` | ✅ 308 en la app · ⏳ nginx (propuesta) |
| 6 | **Alta** | Las imágenes de producto no eran detectables como tales: nombres sin significado, ALT genéricos y sin sitemap de imágenes | — | ✅ Resuelto |
| 7 | **Alta** | Foto de stock de Wix publicada en `/images/` | Restos de la migración | ✅ Eliminada (404) |
| 8 | **Alta** | Favicon = logo de Vercel (Google lo muestra junto a cada resultado) | `app/favicon.ico` de la plantilla | ⏳ **Propuestas listas, pendiente de aprobación (§17.2-A)** |
| 9 | **Alta** | No existe el archivo del logo (Organization.logo) | El logo de la web es texto | ⏳ **Requiere el logo oficial** |
| 10 | **Media** | Hero de Performance con la imagen rota (`IMG_3188_edited.jpg`) | El archivo nunca se subió a git (desde el commit `d4c85fb`) | ⏳ **6 alternativas presentadas, pendiente de aprobación (§17.2-B)** |
| 11 | **Media** | Footer «Contact/Contacto» → `/en/contact`: 404 en todas las páginas, y Next la precarga (error en la consola) | La página no existe | ⏳ **Decisión de contenido** |
| 12 | **Media** | La marca aparecía duplicada en 9 titles y había un title duplicado | Plantilla `%s \| NitricX` con titles que ya incluían «— NitricX» | ✅ Resuelto |
| 13 | **Media** | `/investors` con canonical a la Home | La página no definía `alternates` y heredaba los del layout | ✅ Resuelto |
| 14 | **Media** | Ingredientes pesaba 8,3 MB (4 PNG de unos 2 MB con `<img>` sin optimizar) | `FlavorsSection` no usaba `next/image` | ✅ Resuelto |
| 15 | **Media** | `public/` servido con `Cache-Control: max-age=0` | Valor por defecto de Next para `public/` | ✅ 1 día + SWR 7 días |
| 16 | **Baja** | LCP en mobile de 4–6 s en producción (el elemento LCP es el H1 animado) | El H1 entra con la animación de framer-motion (opacity 0 → 1) | ⏳ Cambiarlo altera la animación (ver §9) |
| 17 | **Baja** | `IMG_3256.jpeg` e `IMG_3259.jpeg` referenciadas en el código | Array `images` en `LifestyleSection.tsx` **que nunca se renderiza** (código muerto) | ℹ Sin impacto visible ni SEO |
| 18 | **Baja** | 24 archivos sin uso en `public/` (incluido `video_old.mp4` de 24 MB) | Restos de diseño | ⏳ Borrarlos requiere autorización (§11) |
| 19 | **Baja** | `<meta name="keywords">` | Plantilla anterior | ✅ Retirado (Google lo ignora) |

---

## 4. Cambios implementados

### 4.1 Sitemaps y robots (Fases 2–4)

- **`app/sitemap.ts`** genera `/sitemap.xml` de forma estática en el build (HTTP 200, `application/xml`).
  - Incluye las 7 rutas indexables × 2 idiomas, cada una con sus `xhtml:link` `en`/`es`/`x-default`.
  - Los artículos nuevos del blog se incorporan solos (`postSlugs`).
  - Las páginas nuevas se añaden en `lib/seo/routes.ts`.
  - `lastmod` **solo** aparece donde hay una fecha real (la fecha de publicación de los artículos). Las páginas estáticas lo omiten en lugar de inventar una fecha en cada build.
- **`app/image-sitemap.xml/route.ts`** genera `/image-sitemap.xml` con el namespace oficial `http://www.google.com/schemas/sitemap-image/1.1`. Cada página localizada lista las imágenes oficiales que renderiza. Solo usa `<image:loc>`, porque Google retiró `title`, `caption` y `license` en 2022.
- **`app/robots.ts`**:
  - `Allow: /` para `*`, `Googlebot` y `Googlebot-Image`
  - declara ambos sitemaps
  - **no** bloquea JS, CSS, imágenes ni las URLs de Wix (Google necesita rastrearlas para ver el 410)
  - `/investors` usa `noindex` en lugar de `Disallow` (un `noindex` solo funciona si la página es rastreable)

**robots.txt resultante:**
```
User-Agent: *
Allow: /

User-Agent: Googlebot
User-Agent: Googlebot-Image
Allow: /

Sitemap: https://www.nitricx.com/sitemap.xml
Sitemap: https://www.nitricx.com/image-sitemap.xml
```

### 4.2 Imágenes (Fase 3)

| URL antigua (308 →) | URL nueva | Página(s) | Categoría |
|---|---|---|---|
| `/images/flavors/coconut.png` | `/images/products/nitricx-coconut-12-oz-can-flavor-label.png` | Home | Lata/sabor |
| `/images/flavors/blueberry.png` | `/images/products/nitricx-blue-raspberry-12-oz-can-flavor-label.png` | Home | Lata/sabor |
| `/images/flavors/black.png` | `/images/products/nitricx-black-cherry-12-oz-can-flavor-label.png` | Home | Lata/sabor |
| `/images/flavors/grape.png` | `/images/products/nitricx-grape-12-oz-can-flavor-label.png` | Home | Lata/sabor |
| `/images/coco.png` | `/images/products/nitricx-coconut-12-oz-can.png` | Ingredientes | Lata/sabor |
| `/images/blue.png` | `/images/products/nitricx-blue-raspberry-12-oz-can.png` | Ingredientes | Lata/sabor |
| `/images/black.png` | `/images/products/nitricx-black-cherry-12-oz-can.png` | Ingredientes | Lata/sabor |
| `/images/grape.png` | `/images/products/nitricx-grape-12-oz-can.png` | Ingredientes | Lata/sabor |
| `/images/performance.png` | `/images/products/nitricx-performance-drink-12-oz-can.png` | Performance | Producto |
| `/images/plants.png` | `/images/ingredients/nitricx-s7-plant-based-blend-ingredients.png` | Home | Ingredientes |
| `/images/ceo.png` | `/images/about/giovanni-carlo-palumbo-founder-nitricx.png` | About | Fundador |
| `/images/s7_works.png` | `/images/blog/why-s7-works-nitric-oxide-booster.png` | Blog | Blog |
| `/images/market_berverage.png` | `/images/blog/functional-beverage-market-growth.png` | Blog | Blog |

- **Las URLs antiguas siguen respondiendo** con una redirección **308 permanente** (`next.config.ts`). Así se conserva cualquier enlace o señal de indexación existente.
- **ALT localizados**, por ejemplo «NitricX Black Cherry natural performance drink, 12 oz can» / «Bebida de rendimiento natural NitricX sabor Cereza Negra, lata de 12 oz». Antes eran genéricos: «NitricX Black Cherry», «NitricX performance». Los emojis decorativos mantienen `alt=""`. El ALT del S7® reutiliza el texto visible aprobado.
- **Detectabilidad**: todas las imágenes del sitemap son elementos `<img>` en el **HTML del servidor**, verificado de forma automática. Ninguna imagen de producto depende de CSS, canvas ni de que el usuario interactúe.
- **Formato y peso**: las 4 latas de Ingredientes y la lata de Performance pasan a `next/image`, que sirve WebP o AVIF redimensionados en lugar del PNG de 2 MB. Se usa la misma calidad (75) que ya tenían las latas de la Home. Se respeta la transparencia y el archivo PNG original **no se modifica**: el sitemap y Google Imágenes apuntan al PNG en alta resolución. Además tienen `width`/`height` explícitos (sin CLS) y carga diferida (están fuera del primer viewport).
- **`og-image.jpg` (1200×630)**: composición de las 4 latas oficiales sobre el fondo de la marca (`#050507`). No incluye texto ni elementos nuevos.

### 4.3 Metadata on-page (Fase 5)

Módulos: `lib/seo/pages.ts` (textos), `lib/seo/metadata.ts` (construcción) y `lib/seo/site.ts` (dominio, hreflang).

**Todos los textos son copy ya aprobado** que existía en el sitio: titles, descriptions y títulos OG. Solo cambió su estructura: una sola mención de la marca y titles únicos. **No se modificó ningún texto visible.**

| Ruta | Title EN | Title ES |
|---|---|---|
| `/` | NitricX™ — Premium Natural Performance Drink | NitricX™ — Bebida Premium de Rendimiento Natural |
| `/performance` | Performance — Engineered for Elite Athletes \| NitricX | Rendimiento — Diseñada para Atletas de Élite \| NitricX |
| `/ingredients` | Ingredients — The S7® Blend & Full Formula \| NitricX | Ingredientes — El S7® Blend y la Fórmula Completa \| NitricX |
| `/about` | About NitricX — The Mastermind Behind the Formula | Sobre NitricX — La Mente Maestra Detrás de la Fórmula |
| `/blog` | NitricX Blog — Science. Performance. No Fluff. | Blog NitricX — Ciencia. Rendimiento. Sin Relleno. |
| `/blog/why-s7-works` | Why S7® Works: The Science Behind NitricX's Core Formula | Por Qué Funciona el S7®: La Ciencia Detrás de la Fórmula Central de NitricX |
| `/blog/functional-beverage-market` | Why the Functional Beverage Market Keeps Growing \| NitricX | Por Qué el Mercado de Bebidas Funcionales Sigue Creciendo \| NitricX |
| `/investors` (noindex) | Investor Relations \| NitricX | Relación con Inversionistas \| NitricX |

Cada página incluye:
- `description`
- `canonical` absoluto autorreferencial
- `hreflang` en/es/x-default
- `og:type`, `og:url`, `og:locale` y `og:locale:alternate`
- `og:image` con sus dimensiones reales y ALT localizado
- `twitter:card=summary_large_image`
- `robots: index, follow` con `googlebot: max-image-preview:large, max-snippet:-1, max-video-preview:-1`

Los artículos usan `og:type=article`, `article:published_time` y su propia portada. Se mantiene un H1 por página. El `<html lang>` es correcto.

### 4.4 SEO internacional (Fase 6)

- Cada versión tiene un canonical **propio**: el español **no** se canonicaliza al inglés.
- hreflang recíproco en `<head>` y en el sitemap. `x-default` → inglés, el idioma por defecto.
- **Acceso directo sin depender de cookies ni de `Accept-Language`**: `/en/*` y `/es/*` responden 200 a cualquier cliente. Solo las rutas sin idioma (`/`, `/about`…) redirigen según el visitante, con un 307 temporal, como recomienda Google para las redirecciones por idioma. Googlebot, que no envía `Accept-Language`, va a `/en`.
- El selector de idioma son botones accesibles (`aria-label`) y también existe el enlace `hreflang` en el HTML. Verificado: `/en/ingredients` → «Español» → `/es/ingredients`.

### 4.5 Datos estructurados (Fase 7)

`lib/seo/jsonld.ts` con `@id` estables (`https://www.nitricx.com/#organization`, `#brand`, `#website`, `#founder`, `#product-<sabor>`):

| Nodo | Dónde | Contenido (solo datos visibles en el sitio) |
|---|---|---|
| Organization | Todas | name «NitricX», alternateName [Nitricx, Nitric X, NITRIC X], url, description, image, brand, founder |
| Brand | Todas | name, alternateName, url, image |
| WebSite | Todas | name, url, inLanguage [en-US, es], publisher → Organization |
| Person | Todas | Giovanni Carlo Palumbo, «Founder & Principal» / «Fundador y Director», foto, url → /about |
| WebPage | Cada página | name, description, inLanguage, isPartOf → WebSite, about → Brand, primaryImageOfPage |
| BreadcrumbList | Todas salvo la Home | Inicio › Sección (› Artículo) |
| ImageObject | Páginas con imágenes oficiales | contentUrl, width/height, caption localizado, creator → Organization |
| Product ×4 | Home | «NitricX Coconut / Blue Raspberry / Black Cherry / Grape», brand → Brand, imágenes de la lata, el tagline visible y la ficha visible («12 oz slim can. Carbonated…»), size «12 oz» |
| BlogPosting | Artículos | headline, description, datePublished, image, author/publisher → Organization |

**Omitido a propósito, porque no hay datos verificados:**
- `logo`: no existe el archivo
- `sameAs`: no hay perfiles sociales publicados
- `offers`, `price`, `availability`, `gtin`, `review`, `aggregateRating`
- dirección
- entidad legal (`parentOrganization`): Palumbo Arosemena Holdings LLC aparece como titular de la marca en el texto legal visible, pero vincularla es una decisión de negocio

**Separación de la entidad Wix**: ningún nodo menciona *Palumbo Corporate Strategies* ni servicios de consultoría. El fundador se conserva como Person (una referencia legítima y aprobada), vinculado a **NitricX** y no a la consultora.

Validación automática: **0 referencias `@id` sin resolver y 0 `@id` duplicados** en las 8 páginas muestreadas. Se adjunta un ejemplo completo: `/es/blog/why-s7-works` (los 8 nodos).

### 4.6 Limpieza de indexación histórica (Fase 8)

`lib/seo/legacy.ts` y `proxy.ts`:

| URL antigua | Antes | Ahora | Motivo |
|---|---|---|---|
| `/services`, `/projects`, `/home`, `/s-projects-basic`, `/tools-and-tips`, `/privacy-policie`, `/blank` | 307 → `/en/…` → 404 | **410 Gone** | Consultoría o Wix sin equivalente en NitricX. El 410 indica que la retirada es intencional y permanente (para Google, 404 y 410 son igual de válidos para retirar una URL; no hay garantía de que el 410 sea más rápido) |
| `/service-page/*`, `/profile/*`, `/post/*`, `/group/*`, `/forum*`, `/event-details/*`, `/members*`, `/account/*`, `/copy-of-*`, `/blank-*`, `/general-*`, `/project-*`, `/projects-*`, `/services-*`, `/blog-1*` | 307 → 404 | **410 Gone** | Prefijos que Wix genera (Bookings, Members, Blog, Forum) |
| `/book-online`, `/plans-pricing`, `/team`, `/portfolio`, `/clients`, `/funds`, `/investment-funds` | 307 → 404 | **410 Gone** | Rutas habituales de Wix y de fondos de inversión, por precaución |
| `/about` | 307 → `/en/about` | **sin cambios** | Es una ruta válida del sitio actual. Google sustituirá el contenido antiguo al rastrearla |
| `/contact` | 307 → `/en/contact` → 404 | **404 directo** | No es 410 porque el footer enlaza a «Contact» y puede crearse esa página (ver §11) |
| Cualquier otra ruta sin idioma desconocida | 307 → 404 | **404 directo** (sin redirección) | Evita cadenas de redirecciones que terminan en un error |
| `/images/11062b_…~mv2.jpg` (stock de Wix) | 200 | **404** | Archivo eliminado |
| `https://nitricx.com/*` | servía el sitio | **308 → `https://www.nitricx.com/*`** | Consolidación del host (para las páginas; los archivos requieren nginx) |

- **Ninguna URL antigua redirige a la Home.**
- Ninguna aparece en los sitemaps.
- Ninguna está bloqueada en robots.txt.
- La página 410 lleva `noindex`, no menciona la empresa anterior y solo enlaza a `/en` y `/es`.

Los cambios de nginx están en [`nginx-seo-proposal.conf`](nginx-seo-proposal.conf) y **no se aplicaron**.

---

## 5. Archivos modificados

**Nuevos:**
`app/robots.ts` · `app/sitemap.ts` · `app/image-sitemap.xml/route.ts` · `components/seo/JsonLd.tsx` · `lib/seo/{site,routes,pages,metadata,images,jsonld,legacy}.ts` · `public/og-image.jpg` · `docs/audits/*`

**Modificados:**

| Archivo | Cambio |
|---|---|
| `proxy.ts` | Apex → www (308), Wix → 410, rutas desconocidas → 404 directo |
| `next.config.ts` | Redirecciones 308 de las imágenes renombradas, `Cache-Control` para `public/` y `poweredByHeader: false` |
| `app/[lang]/layout.tsx` | Metadata por defecto desde `lib/seo` y JSON-LD de la entidad. Se retiró `<meta keywords>` |
| `app/[lang]/{page,performance,ingredients,about,investors}/page.tsx` | Metadata y JSON-LD (WebPage, Breadcrumb, ImageObject y Product) |
| `app/[lang]/blog/page.tsx`, `blog/[slug]/page.tsx` | Igual, más BlogPosting y las dimensiones OG reales |
| `components/sections/FlavorsSection.tsx` | `<img>` → `next/image`, ALT localizado, dimensiones |
| `components/pages/performance/LifestyleSection.tsx` | Igual |
| `components/sections/{FlavorScroll,FormulaSection}.tsx`, `components/pages/about/FounderSection.tsx`, `lib/blog.ts` | Solo las rutas de las imágenes renombradas (`lib/blog.ts` también incluye las utilidades `blogImages` y `getPostDate`) |

**Renombrados:** las 13 imágenes de §4.2 (con `git mv`, se conserva el historial).

**Eliminados:**
- `public/images/11062b_…~mv2.jpg` (stock de Wix)
- `public/{vercel,next,file,globe,window}.svg` (plantilla de create-next-app)

Ninguno estaba referenciado.

---

## 6. Páginas incluidas en `sitemap.xml` (14)

| EN | ES | lastmod |
|---|---|---|
| https://www.nitricx.com/en | https://www.nitricx.com/es | — |
| https://www.nitricx.com/en/performance | https://www.nitricx.com/es/performance | — |
| https://www.nitricx.com/en/ingredients | https://www.nitricx.com/es/ingredients | — |
| https://www.nitricx.com/en/about | https://www.nitricx.com/es/about | — |
| https://www.nitricx.com/en/blog | https://www.nitricx.com/es/blog | 2026-06-02 |
| https://www.nitricx.com/en/blog/why-s7-works | https://www.nitricx.com/es/blog/why-s7-works | 2026-06-02 |
| https://www.nitricx.com/en/blog/functional-beverage-market | https://www.nitricx.com/es/blog/functional-beverage-market | 2026-06-02 |

Se excluyen `/en/investors` y `/es/investors` (`noindex`), las rutas sin idioma (son redirecciones) y las URLs de Wix.

## 7. Imágenes incluidas en `image-sitemap.xml` (13 únicas · 30 entradas)

| Imagen | Páginas (EN y ES) | HTTP | Tipo |
|---|---|---|---|
| `/images/products/nitricx-coconut-12-oz-can-flavor-label.png` | `/` | 200 | image/png |
| `/images/products/nitricx-blue-raspberry-12-oz-can-flavor-label.png` | `/` | 200 | image/png |
| `/images/products/nitricx-black-cherry-12-oz-can-flavor-label.png` | `/` | 200 | image/png |
| `/images/products/nitricx-grape-12-oz-can-flavor-label.png` | `/` | 200 | image/png |
| `/images/ingredients/nitricx-s7-plant-based-blend-ingredients.png` | `/` | 200 | image/png |
| `/images/products/nitricx-coconut-12-oz-can.png` | `/ingredients` | 200 | image/png |
| `/images/products/nitricx-blue-raspberry-12-oz-can.png` | `/ingredients` | 200 | image/png |
| `/images/products/nitricx-black-cherry-12-oz-can.png` | `/ingredients` | 200 | image/png |
| `/images/products/nitricx-grape-12-oz-can.png` | `/ingredients` | 200 | image/png |
| `/images/products/nitricx-performance-drink-12-oz-can.png` | `/performance` | 200 | image/png |
| `/images/about/giovanni-carlo-palumbo-founder-nitricx.png` | `/about` | 200 | image/png |
| `/images/blog/why-s7-works-nitric-oxide-booster.png` | `/blog`, `/blog/why-s7-works` | 200 | image/png |
| `/images/blog/functional-beverage-market-growth.png` | `/blog`, `/blog/functional-beverage-market` | 200 | image/png |

**Excluidas a propósito:**
- `IMG_3188_edited.jpg`, `IMG_3256.jpeg` e `IMG_3259.jpeg`: no existen.
- Los emojis del Flow Experience: son decorativos.
- `og-image.jpg`: es una composición para redes, no una página.
- Las imágenes sin uso.

---

## 8. Imágenes faltantes (punto 1 de la solicitud)

**Búsqueda realizada, sin resultado en ningún sitio:**
- el proyecto completo y el directorio padre `D:\OneDrive\Documents\PROJECTS\NITRICX\` (incluido `source/`)
- todo el historial de git: todas las ramas, incluida `origin/deploy/vercel` (`git rev-list --all` + `ls-tree`)
- `git stash` (vacío)
- producción: los tres archivos dan HTTP 404

Las referencias se introdujeron en el commit `d4c85fb` («Replace old site with new Nitricx site», 2026-06-02) **sin los archivos**.

| Archivo | Dónde se usa | ¿Se ve en pantalla? |
|---|---|---|
| `IMG_3188_edited.jpg` | `PerformanceHero.tsx`: mitad derecha del hero de `/en/performance` y `/es/performance`, a sangre completa, con 50 % de opacidad y un degradado | **Sí, en desktop (≥ 1024 px)**: el área queda vacía y el ALT «NitricX athlete performance» se ve tenue detrás del menú. En mobile ese bloque está oculto (`hidden lg:block`) |
| `IMG_3256.jpeg` | Array `images` de `LifestyleSection.tsx` (aparentemente una galería anterior) | **No.** El array no se usa: la sección solo muestra la lata |
| `IMG_3259.jpeg` | Igual | **No** |

Capturas:
- [`screenshots/missing-IMG_3188_performance-hero-desktop.jpg`](screenshots/missing-IMG_3188_performance-hero-desktop.jpg) (zona marcada en amarillo)
- [`screenshots/performance-hero-mobile-no-image-slot.jpg`](screenshots/performance-hero-mobile-no-image-slot.jpg)

Por el nombre, `IMG_3188_edited.jpg` sería una foto de un atleta o del producto con retoque, en formato horizontal amplio. **No se generó ni se sustituyó ninguna imagen.**

**Cuando aparezca el original**:
1. Copiarlo a `public/images/lifestyle/nitricx-athlete-performance-hero.jpg`, o el nombre que corresponda a su contenido.
2. Actualizar `PerformanceHero.tsx`.
3. Añadirlo a `lib/seo/images.ts` con `pages: ["/performance"]`. Aparecerá solo en el image-sitemap.

---

## 9. Rendimiento y Core Web Vitals (Fase 9)

**Condiciones:**
- **Laboratorio**: Lighthouse 12 con Chromium 156 headless, el mismo equipo y el mismo navegador para el «antes» (`main`, compilado desde un worktree aislado) y el «después» (`feat/seo-optimization`).
- `next start` local, con la mediana de 3 ejecuciones por ruta y formato.
- Mobile: Moto G Power emulado, CPU 4× y red lenta 4G simulada. Desktop: preset de escritorio.
- El TTFB local no es comparable con producción. Los resultados de producción del «antes» se tomaron el 2026-12-04 con Chrome 158.

| Ruta | Formato | Perf. (antes → después) | LCP | FCP | TBT | CLS | Peso total | SEO | Producción antes (perf. · LCP · peso) |
|---|---|---|---|---|---|---|---|---|---|
| `/en` | mobile | 82 → **81** | 4,93 s → **5,12 s** | 1,07 s → 1,07 s | 61 → 53 ms | 0 → 0.018 | 5,3 MB → **5,3 MB** | 100 → 100 | 80 · 5,16 s · 5,3 MB |
| `/en` | desktop | 98 → **98** | 1,16 s → **1,18 s** | 0,30 s → 0,29 s | 0 → 0 ms | 0.009 → 0 | 5,3 MB → **5,4 MB** | 100 → 100 | 90 · 2,05 s · 5,3 MB |
| `/en/ingredients` | mobile | 81 → **91** | 5,13 s → **3,39 s** | 0,76 s → 0,76 s | 49 → 96 ms | 0 → 0 | 8,1 MB → **365 KB** | 100 → 100 | 78 · 6,22 s · 8,1 MB |
| `/en/ingredients` | desktop | 96 → **99** | 1,43 s → **0,90 s** | 0,21 s → 0,21 s | 0 → 0 ms | 0 → 0 | 8,2 MB → **464 KB** | 100 → 100 | 84 · 2,96 s · 8,2 MB |
| `/en/performance` | mobile | 90 → **91** | 3,46 s → **3,32 s** | 0,76 s → 0,76 s | 138 → 147 ms | 0 → 0 | 2,3 MB → **350 KB** | 100 → 100 | 87 · 4,10 s · 2,3 MB |
| `/en/performance` | desktop | 99 → **99** | 0,95 s → **0,92 s** | 0,21 s → 0,21 s | 0 → 0 ms | 0 → 0 | 2,3 MB → **490 KB** | 100 → 100 | 92 · 1,84 s · 2,3 MB |
| `/en/blog/why-s7-works` | mobile | 94 → **95** | 2,93 s → **2,94 s** | 0,76 s → 0,76 s | 92 → 62 ms | 0 → 0 | 361 KB → **364 KB** | 100 → 100 | 92 · 3,36 s · 361 KB |
| `/en/blog/why-s7-works` | desktop | 100 → **100** | 0,61 s → **0,59 s** | 0,21 s → 0,21 s | 0 → 0 ms | 0 → 0 | 489 KB → **508 KB** | 100 → 100 | 100 · 0,77 s · 489 KB |

**Lectura de los resultados:**
- **Ingredientes:** el peso cae de 8,1 MB a 365–464 KB (**−95 %**). LCP en mobile: 5,13 s → **3,39 s**. LCP en desktop: 1,43 s → 0,90 s. Rendimiento en mobile: 81 → **91**.
- **Performance:** el peso cae de 2,3 MB a 350–490 KB (**−80 %**). El LCP no cambia de forma significativa porque el elemento LCP es el texto del hero, no la lata.
- **Home y blog:** sin cambios relevantes (no se tocaron sus imágenes). Las variaciones de ±0,2 s en el LCP y de ±1 punto están dentro del ruido entre ejecuciones. El CLS en mobile de la Home (0 → 0,018) también es ruido de medición: muy lejos del umbral de 0,1, sin ningún cambio de altura en las capturas, y en desktop el valor bajó (0,009 → 0).
- **SEO de Lighthouse:** ya era 100 en `main` (la auditoría de Lighthouse no comprueba robots.txt real, sitemaps, hreflang `x-default` ni datos estructurados), y sigue en 100.
- **Home:** sigue pesando unos 5,4 MB, de los cuales 4,6 MB son el video del hero (ver la tabla de oportunidades más abajo).
- **Objetivos CWV** (LCP ≤ 2,5 s, CLS ≤ 0,1, INP ≤ 200 ms): CLS ✔ en todas las páginas. LCP ✔ en desktop. LCP en mobile ✘ en todas las páginas (2,9–5,1 s en laboratorio), sobre todo por la animación de entrada del H1 y el video del Home. INP no se puede medir en laboratorio (el TBT, su indicador aproximado, es bajo: ≤ 150 ms).

**Datos de campo (usuarios reales):** no disponibles. La API pública de PageSpeed Insights devolvió `429 Quota exceeded`, porque la cuota anónima diaria compartida estaba agotada. Con el tráfico actual es probable que CrUX tampoco tenga datos suficientes. **Todas las cifras de esta sección son de laboratorio**: no deben presentarse como Core Web Vitals reales. Ver la guía de GSC, §10.

**Optimizaciones aplicadas (sin cambios visuales):**
- `next/image` en las latas de Ingredientes y Performance (§4.2).
- `width` y `height` en todas las imágenes nuevas (sin CLS).
- `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` en `/images/*`, `/video.mp4` y `/og-image.jpg`. Antes era `max-age=0`.

**No aplicado (requiere decisión o afectaría la experiencia):**

| Oportunidad | Impacto estimado | Por qué no se hizo |
|---|---|---|
| El LCP en mobile es el **H1 animado** (entra con `opacity: 0`) | Es la causa principal del LCP de 4–6 s | Cambiarlo altera la animación de entrada del hero. Opción: animar solo `transform` y no `opacity`. Requiere aprobación de diseño |
| Video del hero: 4,6 MB, 720p, `preload="auto"` **con pista de audio** aunque se reproduce silenciado | −5 a −15 % del peso del video si se quita el audio. Un `poster` mejoraría el primer pintado | Recodificar el video es modificar un recurso de marca. Se recomienda `ffmpeg -i video.mp4 -an -c:v copy video.mp4` (sin pérdida de calidad) y añadir un `poster` |
| PNG originales de 1,6–2,5 MB | Solo afectan a quien los descarga directamente (Google Imágenes y el sitemap) | Las páginas ya sirven versiones optimizadas. Conviene mantener los originales en alta calidad para Google Imágenes |
| 24 archivos sin uso en `public/` (`video_old.mp4` de 24 MB y otros) | No afectan a la carga, pero son accesibles públicamente | Borrarlos requiere autorización |

---

## 10. Validación (Fase 10)

Herramientas: Playwright 1.56 con Chromium 156 y scripts propios (HTML del servidor con `fetch`; DOM hidratado con Playwright). Se ejecutaron contra `main` y contra la rama con las mismas condiciones.

### 10.1 Regresión visual

Se tomaron **28 capturas de página completa = 14 rutas × 2 viewports** (desktop 1440×900 y mobile 390×844). Las 14 rutas fueron: `/en`, `/es`, `/en/performance`, `/es/performance`, `/en/ingredients`, `/es/ingredients`, `/en/about`, `/es/about`, `/en/investors`, `/es/investors`, `/en/blog`, `/es/blog`, `/en/blog/why-s7-works` y `/es/blog/functional-beverage-market`. De los 4 artículos del blog (2 por idioma) se capturaron 2, uno por idioma y de artículos distintos; los otros 2 comparten plantilla y se validaron con las pruebas de SEO técnico (§10.3), no con capturas. Se compararon píxel a píxel con `main`, con un umbral de color de 30/765. Las capturas que mostraron diferencias se repitieron 3 veces por versión con un scroll lento, para separar el ruido de las animaciones de los cambios reales.

| Resultado | Capturas | Explicación |
|---|---|---|
| **Idénticas (0 píxeles)** | **20** | Home, About, Blog, los dos artículos e Investors, en EN y ES, desktop y mobile |
| Diferencia **determinista e imperceptible** | **8**: Ingredientes y Performance (EN y ES, desktop y mobile) | **0,11–0,45 %** de los píxeles (Ingredientes: 0,11–0,23 %; Performance: 0,32–0,45 %), todos dentro de las dos imágenes que ahora pasan por `next/image` (las 4 latas de Ingredientes y la lata de Performance). Es la recodificación WebP del mismo PNG: mismo tamaño, misma posición, sin cambio de color perceptible. Resultado idéntico en las 3 repeticiones. Zoom en [`zoom-before-after_ingredients-cans-next-image.jpg`](screenshots/zoom-before-after_ingredients-cans-next-image.jpg) y [`zoom-before-after_performance-can-next-image.jpg`](screenshots/zoom-before-after_performance-can-next-image.jpg) |
| Ruido de captura (descartado) | — | En la primera pasada, Investors y el bloque S7 de Ingredientes en mobile dieron diferencias porque algunas animaciones `whileInView` no llegaban a dispararse. Al repetir, **0 píxeles** entre versiones |

Cada repetición entre ejecuciones de la misma versión dio 0 píxeles. Las 28 páginas conservan **exactamente la misma altura**: no hay ningún desplazamiento de layout. Las comparaciones lado a lado están en [`screenshots/`](screenshots/) (`before-after_*.jpg`).

### 10.2 Funcional (idéntico en `main` y en la rama)

| Prueba | Resultado |
|---|---|
| Video del Home | `/video.mp4`, `playing: true`, avanza (t ≈ 3,1 s a los 3 s), `muted`, `loop`, `readyState 4` |
| Flow Experience | 18 nodos animados cambian con el scroll (antes: 18) |
| FlavorScroll (scroll horizontal) | 48 nodos animados, sección de 3 600 px (antes: 48, 3 600 px) |
| Menú mobile | Se abre (`aria-expanded=true`), muestra 8 enlaces y navega a `/en/about` |
| Cambio de idioma | `/en/ingredients` → «Español» → `/es/ingredients` |
| Imágenes cargadas (desktop y mobile, 16 rutas: las 14 de §10.1 más `/en/blog/functional-beverage-market` y `/es/blog/why-s7-works`) | Todas, salvo `IMG_3188_edited.jpg` en Performance desktop (ya existía, §8) |
| DOM hidratado | 1 canonical, 3 hreflang, 2 bloques JSON-LD, el mismo title que en el servidor. No se duplica nada al hidratar |
| Enlaces internos (18 únicos) | 200, salvo `/en/contact` y `/es/contact` → 404 (ya existía, §11) |
| Consola JS | El único error es el 404 de la precarga de `/…/contact` (el mismo que en `main`) |

### 10.3 SEO técnico (HTML del servidor, sin JS)

| Prueba | `main` | Rama |
|---|---|---|
| Problemas detectados (16 páginas: las 14 del sitemap más `/en/investors` y `/es/investors`; sin contar imágenes) | **26 problemas + 1 title duplicado** | **0** |
| `sitemap.xml` válido / URLs | 404 | ✔ XML válido · 14 URLs · todas 200 |
| `image-sitemap.xml` | 404 | ✔ 32 entradas · 14 imágenes 200 `image/*` (13 PNG + la foto JPEG de Performance, §17.10) · todas presentes en el HTML de su página |
| `robots.txt` | 404 | 200 `text/plain` |
| Canonical = la propia URL | 14/16 | 16/16 |
| hreflang en + es + x-default | 0/16 | 16/16 |
| JSON-LD | 0 nodos | 6–14 nodos por página, 0 referencias rotas |
| Menciones de `vercel.app`, `vercel.com`, `wix`, `localhost` o `Palumbo Corporate` en el HTML público | 0 | 0 |

### 10.4 Códigos HTTP

Verificados en el servidor de la rama con el user-agent de Googlebot:

| Petición | Respuesta |
|---|---|
| `/` | 307 → `/en` |
| `/en`, `/es`, páginas y artículos | 200 |
| `/robots.txt`, `/sitemap.xml`, `/image-sitemap.xml`, `/og-image.jpg` | 200 |
| `/services`, `/projects`, `/home`, `/service-page/strategy-consulting`, `/profile/kromerom7/profile`, `/privacy-policie`, `/tools-and-tips`, `/s-projects-basic` | **410** |
| `/random-page`, `/contact`, `/en/services`, `/en/projects`, `/es/nope` | **404** |
| `/images/black.png`, `/images/flavors/coconut.png` (antiguas) | **308** → la nueva URL |
| `/images/11062b_…~mv2.jpg`, `/vercel.svg` | 404 |
| `Host: nitricx.com` + `/en/about?x=1` | **308** → `https://www.nitricx.com/en/about?x=1` |

### 10.5 Build, lint y tests

| | `main` | Rama |
|---|---|---|
| `next build` | ✔ | ✔ 22 páginas estáticas, más `/robots.txt`, `/sitemap.xml` e `/image-sitemap.xml` estáticos |
| `tsc --noEmit` | ✔ | ✔ |
| `eslint` | 6 errores y 4 avisos | 6 errores (**los mismos**: apóstrofes en `WhyS7Works.tsx` y `FunctionalBeverageMarket.tsx`) y **2 avisos** (antes 4: los dos `<img>` migrados a `next/image` ya no generan el aviso `no-img-element`). **Ningún error nuevo**. *Hito final: 0 errores, 1 aviso (§17.8)* |
| Tests automatizados | El proyecto no tiene | — (los scripts de validación de este informe no forman parte del repositorio) |

---

## 11. Pendientes, riesgos y acciones manuales

### 11.1 Requieren decisión o material del negocio

| # | Pendiente | Qué hace falta | Impacto |
|---|---|---|---|
| A | **Logo oficial** | Un archivo vectorial (SVG) o PNG de al menos 512×512 del logo NitricX | Permite `Organization.logo` (el logo en los resultados de Google) y sustituir el **favicon de Vercel** (`app/favicon.ico`, `app/icon.png`, `app/apple-icon.png`). *Propuestas en §17.2-A* |
| B | **Foto `IMG_3188_edited.jpg`** | El archivo original, o la aprobación de otra foto existente para el hero de Performance | Hoy la mitad derecha del hero está vacía en desktop. *Alternativas en §17.2-B* |
| C | **Enlace «Contact» del footer** | Decidir el destino: ¿una página `/contact`, `mailto:`, la sección `#waitlist`? | 404 interno en todas las páginas (también lo ve Googlebot) |
| D | **Perfiles sociales oficiales** | Las URLs exactas (Instagram, LinkedIn, X…) | `sameAs` en Organization: es la señal principal para el panel de conocimiento |
| E | **Precio y disponibilidad** | Solo cuando haya venta real | Sin `offers`, Search Console marcará los Product como «no válidos para fragmentos de producto». Es **esperado** y no penaliza |
| F | **Entidad legal** | ¿Se declara Palumbo Arosemena Holdings LLC como `parentOrganization`? | Opcional. Ya figura como titular de la marca en el texto legal visible |
| G | **Archivos sin uso en `public/`** | Autorización para borrar los 24 archivos de §2.6 | Superficie pública innecesaria (24 MB solo de `video_old.mp4`) |
| H | **LCP del hero** | Aprobación para animar el H1 solo con `transform` | Mejora estimada en el LCP de mobile |
| I | **Video sin pista de audio y con `poster`** | Aprobación | Menos peso y un primer pintado más rápido |

### 11.2 Infraestructura (requiere autorización)

- **nginx**: [`nginx-seo-proposal.conf`](nginx-seo-proposal.conf) consolida `http://`, `https://nitricx.com` y los archivos en `https://www` con un solo 301. La app ya cubre las páginas con un 308, pero **los archivos** (`/images/*`, `/robots.txt` en el apex) solo los cubre nginx.
- **DNS**: el registro TXT para verificar el dominio en Search Console.

### 11.3 Riesgos

| Riesgo | Mitigación |
|---|---|
| Las URLs antiguas de las imágenes dejan de servir el archivo directamente | Redirección 308 a la nueva URL. Google transfiere las señales |
| La lista de URLs de Wix con 410 podría incluir alguna ruta futura legítima (`/team`, `/clients`…) | Antes de crear una página con esos nombres, quitarla de `lib/seo/legacy.ts`. Están documentadas en el código |
| `Cache-Control` de 1 día: si se reemplaza una imagen **con el mismo nombre**, algunos visitantes verán la anterior hasta 24 h | Usar un nombre nuevo al cambiar una imagen, que es la práctica recomendada para SEO de imágenes |
| La redirección apex → www depende de que nginx envíe la cabecera `Host` real | En producción ya se observa que Next recibe `nitricx.com` (sus redirecciones mantienen el host). La propuesta de nginx la fija de forma explícita |
| Desaparición lenta de los resultados de Wix | El 410 (como un 404) hace que Google retire la URL cuando la vuelve a rastrear; el plazo no está garantizado. Si un resultado de la empresa anterior confunde a quien busca la marca, se puede pedir la eliminación temporal **sin esperar** (guía de GSC, §8) |
| La desindexación depende de Google | Plazos orientativos en la guía de GSC, §11 |

### 11.4 Acciones manuales después del despliegue

Detalladas en [`GOOGLE_SEARCH_CONSOLE_GUIDE.md`](GOOGLE_SEARCH_CONSOLE_GUIDE.md):
1. Ejecutar las comprobaciones con curl.
2. Verificar la propiedad del dominio (TXT).
3. Enviar los 2 sitemaps.
4. Inspeccionar las URLs y solicitar su indexación.
5. Revisar la indexación de las URLs de Wix.
6. Usar las eliminaciones temporales si hace falta.
7. Hacer el seguimiento a 7, 14, 30, 60 y 90 días.

---

## 12. Palabras clave (análisis cualitativo)

**No se presentan volúmenes de búsqueda**: no hay acceso a una fuente fiable (Google Keyword Planner o Search Console con datos) y no se inventan.

Lo que sí se midió es el número de apariciones de cada término en el **texto visible** de las 7 páginas públicas de cada idioma, para saber qué términos puede respaldar el contenido actual:

| Término (EN) | Apariciones | Valoración |
|---|---|---|
| NitricX / Nitric X | 35 / 18 | ✔ Marca. Las variantes «Nitricx» y «Nitric X» están en `alternateName` |
| nitric oxide | 16 | ✔ Fuerte y coherente con el S7® |
| plant-based / plant-powered | 11 / 4 | ✔ |
| performance drink / natural performance drink | 3 / 1 | ✔ Es el posicionamiento del title de la Home |
| recovery | 11 | ✔ |
| athlete | 6 | ✔ |
| pre-workout | 4 | ⚠ El copy aprobado lo usa. Conviene decidir si se mantiene como categoría |
| endurance | 3 | Débil |
| sports drink / sports performance beverage | 1 / 0 | ✘ El contenido no lo respalda |
| cyclist(s) | **0** | ✘ No se puede posicionar sin contenido específico |
| energy drink | 4 | ⚠ Aparece como contexto de mercado (Investors y blog). **No** usarlo como categoría del producto |

| Término (ES) | Apariciones | Valoración |
|---|---|---|
| óxido nítrico | 16 | ✔ |
| a base de plantas | 7 | ✔ |
| recuperación | 11 | ✔ |
| atleta | 6 | ✔ |
| bebida de rendimiento | 2 | ✔ Está en el title de la Home |
| pre-entreno | 4 | ⚠ Igual que en EN |
| resistencia | 3 | Débil |
| bebida deportiva | 1 | Débil |
| rendimiento deportivo | **0** en el texto visible (solo en la meta description) | ✘ |
| ciclista | **0** | ✘ |
| energizante / bebida energética | 0 / 1 | ✔ No se posiciona como energizante |

**Conclusión:** el contenido actual respalda «NitricX», «natural / plant-based performance drink», «nitric oxide / óxido nítrico» y «S7® Blend». Para competir por «sports drink for cyclists», «bebida para ciclistas» o «bebida de rendimiento deportivo» **hace falta contenido nuevo**, que debe aprobarse (§13). No se añadieron palabras clave a los textos visibles ni se ocultó contenido.

---

## 13. Recomendaciones futuras de contenido y posicionamiento

Todas requieren aprobación del contenido y de las afirmaciones (claims):

1. **Página por sabor**, por ejemplo `/en/flavors/black-cherry` y `/es/sabores/cereza-negra`. Cada una con su lata, sus notas (ya aprobadas) y la ficha. Es la vía más directa para Google Imágenes («nitricx black cherry») y para un Product completo cuando haya precio.
2. **Artículos de blog dirigidos a disciplinas** (ciclismo, running, deportes de resistencia), solo con afirmaciones respaldadas por la evidencia del S7® que ya cita el sitio.
3. **Página de contacto o de prensa** (resuelve el pendiente C) con un kit de prensa: logo, latas en alta resolución y descripciones oficiales. Los enlaces de medios a ese kit refuerzan la entidad.
4. **Perfiles sociales coherentes** con el nombre «NitricX» y un enlace a `https://www.nitricx.com`, y después `sameAs` en el JSON-LD.
5. **Una sola forma de escribir la marca.** Hoy conviven «NitricX», «NITRIC X™», «NitricX®» y «Nitricx». Unificar ayuda a Google a no confundirla con Nytricx o BSN Nitrix.
6. **Ficha de empresa en Google** (si hay punto de venta o dirección comercial) y **Merchant Center** cuando haya venta online.
7. Revisar la consistencia de los claims entre páginas, por ejemplo «40 % más óxido nítrico» con su asterisco y su fuente, antes de usarlos en datos estructurados.

---

## 14. Procedimiento de despliegue

> **Actualizado el 2026-12-04 (§18).** La primera versión de esta sección suponía un `next start` gestionado por pm2 o systemd, porque el repositorio no documentaba el servidor. El responsable verificó la infraestructura real: **AWS EC2 + Docker Compose** (servicio `nitricx`, contenedor `nitricx-web`, imagen `app-nitricx`, `127.0.0.1:3001`), Next.js **standalone** y nginx con Let's Encrypt. El procedimiento vigente, con comandos exactos, es **[`DEPLOY_RUNBOOK.md`](DEPLOY_RUNBOOK.md)**.

Resumen del procedimiento manual (sin GitHub Actions, intencionadamente):
1. **Preparación** (solo lectura): repositorio, commit, Compose, espacio en disco, imagen y contenedor actuales.
2. **Respaldo**: los cuatro archivos locales del servidor, el commit y la **imagen en ejecución**, con un tag `app-nitricx:rollback-…`.
3. **Reconciliación** del árbol de trabajo: restaurar solo `next.config.ts`, apartar los tres archivos Docker no versionados y hacer `git pull --ff-only` (ahora vienen de GitHub).
4. **Imagen candidata** construida aparte y validada en `127.0.0.1:3101`, sin tocar `nitricx-web`. Puede validarse con la suite completa mediante un túnel SSH.
5. **Activación**: `docker image tag … app-nitricx:latest` y `docker compose up -d --no-build --no-deps --force-recreate nitricx`.
6. **Validación**: `BASE_URL=https://www.nitricx.com npm run test:seo` (88), matriz `curl` y comprobaciones manuales.
7. nginx y Search Console: después, solo con autorización.

## 15. Procedimiento de rollback

- **Contenedor, inmediato y sin recompilar:** volver a etiquetar como `app-nitricx:latest` la imagen respaldada en el paso 2 y ejecutar `docker compose up -d --no-build --no-deps --force-recreate nitricx`. Tarda segundos. `--no-build` impide que Compose reconstruya la imagen nueva. Se simuló localmente con Compose (§18.3). Detalle en el runbook, G.1.
- **Código, distinto del rollback del contenedor:** revertir el merge en GitHub (`git revert -m 1 <merge>` mediante un PR) y desplegar de nuevo con el procedimiento normal. Runbook, G.2.
- No hay migraciones ni datos persistentes que revertir. El contenedor no tiene volúmenes.
- **Efecto del rollback:** vuelven los 404 de robots, sitemap y OG; desaparecen los 410; las URLs nuevas de las imágenes darían 404; y vuelve el video con audio, sin póster. **Si Google ya rastreó las URLs nuevas**, conviene conservar `public/images/products/*` o redirigir las URLs nuevas a las antiguas.
- **nginx:** es independiente de la aplicación. Se restaura la copia de seguridad del archivo y se ejecuta `nginx -t` y `nginx -s reload` ([`nginx-seo-proposal.conf`](nginx-seo-proposal.conf), paso F).
- **Search Console:** no requiere acciones.
- **Video:** el original con audio está guardado fuera del repositorio en `NITRICX/source/backup/video.original-with-audio.mp4`, y también en el historial de Git.

## 16. Estado final de Git

- Rama: `feat/seo-optimization`, creada desde `main` @ `29d318b`. El árbol de trabajo de `main` estaba limpio al empezar.
- **Sin commits, sin push y sin deploy.** Todos los cambios están en el árbol de trabajo:
  - los renombrados y borrados de `public/` están preparados en el índice con `git mv` y `git rm`
  - los archivos nuevos están marcados con *intent-to-add* para que aparezcan en `git diff`
- Para revisar los cambios: `git status` y `git diff main` (incluye los archivos nuevos). El resumen del hito de consolidación está en §17.

---

## 17. Hito final — SEO Release Readiness (2026-12-04)

Consolidación pedida tras aprobar técnicamente el informe. Todo sigue en `feat/seo-optimization`, **sin commit, push ni deploy**, y sin tocar DNS, Wix, AWS ni Search Console. Las decisiones visuales y comerciales se presentaron primero en §17.2, sin aplicarlas. Tras la aprobación del responsable, se aplicaron en §17.10. El checklist final está en §17.11.

### 17.1 Cambios de este hito (implementados)

| Área | Cambio | Archivos |
|---|---|---|
| **LCP / animación del hero** | Las entradas del hero (eyebrow, H1, párrafo y botones) pasan de framer-motion a una animación **CSS** (`.reveal-up`) con **la misma duración, retardo, desplazamiento y curvas** (fundido `easeOut`, deslizamiento `easeInOut`, H1 con `cubic-bezier(0.2, 0.8, 0.2, 1)`, igual que framer). La diferencia es que arranca con el primer pintado y no espera a que hidrate JavaScript. Se usa la propiedad `translate`, que no interfiere con otros `transform`. Con `prefers-reduced-motion: reduce` el contenido aparece sin animación. Se aplicó a la Home y, con la misma técnica, a los heroes de Ingredients, Performance e Investors | `app/globals.css`, `components/ui/reveal.ts` (nuevo), `components/sections/Hero.tsx`, `components/pages/{ingredients/IngredientsHero,performance/PerformanceHero,investors/InvestorsHero}.tsx` |
| **Video del Home** | Se **eliminó la pista de audio**: el video se reproduce siempre silenciado y no hay control para activar el sonido. Se hizo con copia de flujo (`-c:v copy`), sin recodificar: los 240 fotogramas son **idénticos bit a bit** (MD5 por fotograma) y se mantienen 1280×720, 24 fps y 10 s. El archivo baja de 4 606 038 a 4 434 084 bytes (−172 KB). Se añadió `poster`: el **primer fotograma** del propio video en WebP de 29 KB, para que el hero no esté en negro mientras carga y la transición al video no se note. Se mantiene `preload="auto"`: con `autoplay`, el navegador descarga el video igualmente, y bloquear el video en Lighthouse no cambió el LCP (§17.4). El original con audio está en `NITRICX/source/backup/video.original-with-audio.mp4`, fuera del repositorio y de `public/`. Se generó primero en un archivo temporal, se validó y después se sustituyó | `public/video.mp4`, `public/video-poster.webp` (nuevo), `components/sections/Hero.tsx`, `next.config.ts` (caché del póster) |
| **Código muerto** | Se eliminó el array `images` de `LifestyleSection.tsx`: era una constante no exportada y sin referencias, y apuntaba a `IMG_3256.jpeg` e `IMG_3259.jpeg`, que no existen. También se quitaron las claves `imageAlt`, que ya no se usaban (el ALT viene de `lib/seo/images.ts`) | `components/pages/performance/LifestyleSection.tsx` |
| **ESLint** | Se corrigieron los **6 errores heredados**: los apóstrofes ahora usan `&apos;`, que se muestra exactamente igual. El aviso de variable sin uso desapareció con la eliminación anterior. Quedaba 1 aviso (el `<img>` del hero de Performance), que se resolvió al migrar la foto aprobada a `next/image`: **0 avisos** (§17.10-2) | `components/pages/blog/posts/WhyS7Works.tsx`, `FunctionalBeverageMarket.tsx` |
| **robots.txt** | Se eliminó la directiva `Host`. Google solo admite `user-agent`, `allow`, `disallow` y `sitemap` ([robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt)), y Bing tampoco la usa. El host canónico ya lo fijan las redirecciones y `rel=canonical` | `app/robots.ts` |
| **JSON-LD** | Se quitó `inLanguage` de los nodos **Product**, porque no es una propiedad válida de Product en schema.org (es de CreativeWork). Se documentó por qué Product no es apto para resultados enriquecidos sin `offers`. Se **revisó y descartó `VideoObject`** (§17.2-F) | `lib/seo/jsonld.ts` |
| **Documentación del código** | Se corrigió el comentario que decía que el 410 se desindexa «más rápido» que el 404 | `lib/seo/legacy.ts` |
| **Pruebas automatizadas** | Suite **Playwright Test** con un solo runner y sin servicios externos: al cierre, 42 pruebas de rastreo (HTTP, sin navegador) y 23 de navegador × 2 viewports (88 en total, §17.5). Documentación en [`tests/README.md`](../../tests/README.md) y resultados en §17.5 | `playwright.config.ts`, `tests/**` (nuevo), `package.json` (`test:seo`, `@playwright/test` 1.62.1 exacta), `.gitignore` |
| **Propuestas de marca** | Logo y favicon extraídos de los recursos originales, sin redibujar (§17.2-A) | `docs/audits/brand-proposals/` (nuevo) |
| **Propuestas de foto** | Composición con 6 alternativas renderizadas en la página real (§17.2-B) | `docs/audits/screenshots/performance-hero-photo-options.jpg` |
| **Documentación** | Guía de GSC corregida (§17.6), nginx revisado (§17.7) y correcciones en este informe (§1, §4.1, §5, §10, §11.3, §14, §15) | `docs/audits/*` |

**Comprobación visual de la animación CSS.** Se tomaron 28 capturas (las mismas 14 rutas × 2 viewports de §10.1) de la build anterior y de la nueva, con animaciones CSS desactivadas para comparar el estado final. Resultados:
- Las **28 tienen exactamente la misma altura**.
- **15 son idénticas** píxel a píxel.
- Las otras 13 difieren entre un 0,0004 % y un 1,37 %, siempre en las zonas que anima framer con JavaScript: las 18 partículas flotantes del hero y las secciones `whileInView` de más abajo.
- Para confirmar que es ruido, se repitieron las capturas de la **misma** build nueva y se compararon entre sí: difieren **hasta un 2,09 %**, más que entre versiones, y en las mismas zonas.

Conclusión: el estado final de la página es igual y no hay cambios de diseño.

### 17.2 Decisiones pendientes del negocio (propuestas presentadas)

> **Actualización (2026-12-04):** el responsable tomó las decisiones, y estas se aplicaron como se detalla en **§17.10**. Esta sección conserva las propuestas tal como se presentaron.

#### A. Logo oficial y favicon — **prioritario**

> **Decisión:** opción A, aplicada (§17.10-1).

**Qué hay disponible.** Se revisaron todos los recursos gráficos del proyecto (`public/`, `source/` y los fotogramas de los videos).
- **No existe ningún archivo vectorial** (SVG, AI o EPS) ni un PNG del logo aislado.
- El logo completo solo aparece **impreso** en dos sitios:
  - **En las latas:** «NitricX» en blanco, con una **X roja de trazos curvos** detrás de «cX». En la lata está rotado 90°, tiene gotas de agua y la X roja **queda cortada** por el borde del cilindro. No sirve como fuente.
  - **En la insignia circular** de las cuatro etiquetas de sabor (`*-flavor-label.png`): el mismo logo, plano y **completo**, sobre azul marino, con un disco de ~239 px. Es la **única fuente fiel**.
- La X roja está detrás de la «c» y de la X blanca. Aislar el «símbolo X» exigiría **redibujar** la parte tapada, así que no se hizo.

**Qué se preparó.** Todo sale de esa insignia, solo con recorte, separación del fondo y reescalado. No se redibujó nada. El proceso es reproducible con `node docs/audits/brand-proposals/extract.mjs <dir>` y `proposals.mjs`:

![Propuestas de favicon](brand-proposals/favicon-proposals.jpg)

| Propuesta | Archivos listos (`brand-proposals/`) | Valoración |
|---|---|---|
| **A · Insignia original** (disco azul con el logo, como en la etiqueta) | `A-insignia/favicon.ico` (16/32/48), `icon-192.png`, `icon-512.png`, `apple-icon.png` (180, fondo opaco) · `logo-badge.png` (239 px) | **Recomendada.** Es el emblema tal como existe. Se reconoce incluso a 16 px (disco azul con la X roja) y tiene fondo propio, así que funciona sobre blanco. Google pide para `Organization.logo` que se vea bien sobre fondo blanco y que mida ≥ 112×112 px ([logo](https://developers.google.com/search/docs/appearance/structured-data/logo)). Es la única opción que cumple ambas cosas con los recursos actuales |
| **B · Wordmark sobre el negro del sitio** (`#050507`, colores de la lata Black Cherry/Performance) | `B-wordmark-negro/*` | Coherente con el diseño oscuro, pero a 16–32 px el texto «NitricX» no se lee |
| C · Recorte centrado en la X roja | (solo en la hoja comparativa) | **No recomendada**: corta las letras («tricX») |
| Logo completo transparente | `logo-wordmark-transparent.png` (205×145) | Para fondos oscuros. **No sirve** para `Organization.logo`: el texto es blanco y desaparece sobre fondo blanco |

**Limitación.** La fuente mide 239 px, así que el icono de 512 px está **reescalado ×2,1** y se ve algo blando. Es aceptable para favicons y PWA, pero **se recomienda pedir al diseñador el archivo vectorial (SVG/AI)**. Con él se regeneran los mismos archivos sin pérdida.

**Al aprobar** (≈ 15 min; no hay que tocar el diseño):
1. Copiar los archivos de la opción elegida a `app/favicon.ico`, `app/icon.png` y `app/apple-icon.png` (convención de Next.js), y borrar el favicon por defecto.
2. Publicar `logo-badge.png` como `/images/brand/nitricx-logo.png` y añadir `logo` (ImageObject) a Organization en `lib/seo/jsonld.ts`.
3. Añadirlo al inventario de `lib/seo/images.ts`. No se incluye en el sitemap de imágenes porque no es una imagen de contenido.
4. Quitar el `test.fail()` de `tests/e2e/identity.spec.ts` y la entrada de `tests/known-issues.ts`.

#### B. Fotografía del hero de Performance

> **Decisión:** opción 3 (ciclista en carretera de montaña), aplicada (§17.10-2).

`IMG_3188_edited.jpg` sigue sin aparecer. **No hay fotografías deportivas sueltas en el proyecto**: las fotos existentes son de producto (latas) o el retrato del fundador. Las alternativas reales son **fotogramas de los videos de la propia marca**, más una foto de producto. Se renderizaron en la página real (desktop 1440×900, con el degradado y la opacidad del 50 % que ya aplica el diseño), sin cambiar el código:

![Opciones para el hero de Performance](screenshots/performance-hero-photo-options.jpg)

| # | Origen | Valoración |
|---|---|---|
| 1 | `video.mp4` 1,5 s (atleta bebiendo NitricX en gimnasio) | Buena: producto visible y contexto deportivo |
| **2** | `video.mp4` 3,4 s (atleta en estudio negro) | **Recomendada**: el fondo negro se funde con el diseño y es la imagen más limpia |
| 3 | `video.mp4` 7 s (ciclista en carretera de montaña) | Buena para el público de resistencia y ciclismo (§12) |
| 4 | `video_old.mp4` 8 s (primer plano bebiendo) | Válida, aunque es de un video retirado |
| 5 | `video_old.mp4` 17 s (ciclista en ladera) | No: el fotograma tiene bandas negras (letterbox) |
| 6 | `IMG_0541-1_JPG.jpg` (lata dorada en gimnasio) | No: 600 px, y la lata dice **«Pump»**, que no es ninguno de los 4 sabores aprobados |

Notas:
- Los fotogramas de `video.mp4` miden 1280×720. Es suficiente para un fondo al 50 % de opacidad en media pantalla, aunque no es una fotografía de alta resolución.
- En el fotograma 1 se ve, abajo a la derecha, el **destello ✦ que añaden algunos generadores de video**. Está en el propio video del Home. Conviene que marketing lo confirme.

**Al aprobar**:
1. Extraer el fotograma en máxima calidad con un nombre descriptivo (por ejemplo, `nitricx-athlete-performance.jpg`).
2. Migrar el `<img>` a `next/image`. Esto elimina el último aviso de ESLint.
3. Añadir ALT en EN y ES.
4. Quitar el `test.fail()` correspondiente.

#### C. Footer — «Contact» — **hallazgo importante**

> **Decisión:** opción a (`mailto:`), aplicada tras verificar el origen de la dirección (§17.10-4). La waitlist pasa a ser un hito propio, y el formulario ya no confirma registros que no se guardaron ([`WAITLIST_AUDIT.md`](WAITLIST_AUDIT.md)).

El enlace apunta a `/{lang}/contact`, que no existe (404 en todas las páginas). Al revisar el destino natural, la sección de waitlist del Home (`#waitlist`), se encontró algo más grave:

> **El formulario de la waitlist no guarda nada.** `components/sections/Waitlist.tsx` simula el envío (`// Simulate API call — replace with real endpoint`): espera 0,9 s y muestra «You're on the list» / «Ya estás en la lista» sin enviar el correo a ningún sitio. Los visitantes que se apuntan creen estar en la lista y se pierden.

Como el destino no es funcional, el enlace **no se cambió**. Opciones:

| Opción | Texto EN / ES | Destino | Comentario |
|---|---|---|---|
| a | Contact / Contacto | `mailto:management@nitricx.com` | Es el único contacto real publicado, pero hoy aparece como contacto **de inversionistas** (página Investors). Hay que confirmar que sirve como contacto general |
| b | Early Access / Acceso anticipado | `/{lang}#waitlist` (ya funciona desde cualquier página, como el botón del menú) | **Solo después de conectar el formulario** a un servicio real (lista de correo o CRM). El texto coincide con el destino |
| c | — | quitar el enlace | Elimina el 404 sin crear información nueva |

**Recomendación:** (c) o (a) ahora, y (b) cuando el formulario funcione. **Prioridad de negocio:** conectar el formulario antes de cualquier campaña.

#### D. Variante de la animación del H1 (aprobación visual)

> **Decisión:** variante B (sin el retardo de 0,4 s), aplicada. La cifra de 1,69 s de la tabla no se reprodujo en la build final; la explicación y las mediciones definitivas están en §17.10-3.

La versión implementada (A) conserva la animación idéntica. Si se quiere acercar más el LCP mobile al objetivo en Lighthouse (§17.4), hay dos variantes medidas inyectando solo el CSS, sin tocar el código:

| Variante | Cambio visual | LCP mobile (Chrome real, CPU ×4, 4G lento, mediana de 5) |
|---|---|---|
| Antes (framer-motion) | — | **≈ 6,9 s** |
| **A (implementada)** | ninguno | **2,16 s** |
| B | el H1 empieza sin el retardo de 0,4 s | 1,69 s (no reproducible en la build final, §17.10-3) |
| C | el H1 solo se desliza, sin fundido (se ve desde el primer pintado) | 1,14 s (= FCP) |

#### E. Datos estructurados: Product y `parentOrganization`

> **Decisión:** mantener Product; no incorporar `parentOrganization` ni `VideoObject`.

- **Product.** Recomendación: **mantenerlo**. Sin `offers`, `review` o `aggregateRating` no es apto para resultados enriquecidos de producto. Google lo exige así ([Product snippet](https://developers.google.com/search/docs/appearance/structured-data/product-snippet)), y Search Console lo mostrará como no apto. Aun así, no penaliza, vincula las latas y los sabores oficiales con la marca, y deja todo listo para añadir `offers` el día que haya precio y disponibilidad publicados. La alternativa es quitarlo hasta el lanzamiento comercial, para que Search Console no muestre esos avisos.
- **`parentOrganization`.** **No se incorporó.** Dato para la decisión: entre los archivos del sitio hay una captura del registro de la marca «NITRIC X» (clase 032, estado *LIVE/PENDING*) cuyo titular es **Palumbo Arosemena Holdings LLC (Wyoming, EE. UU.)**. Hay que decidir si se declara.
- Siguen sin publicarse precios, reviews, disponibilidad y perfiles sociales (`sameAs`). Las pruebas lo verifican (§17.5).

#### F. VideoObject — **no recomendado**

Google solo indexa vídeos que son el contenido principal de una *watch page*; si el vídeo es complementario, la página no cuenta como tal. Así lo dice la ayuda de la herramienta de inspección de URLs: *«only videos that are on a watch page are eligible for indexing»* ([URL Inspection](https://support.google.com/webmasters/answer/9012289)). Además, `VideoObject` exige `name`, `thumbnailUrl` y `uploadDate`.

El vídeo del Home es un fondo decorativo, en bucle, sin título ni fecha de publicación. Marcarlo obligaría a inventar datos, y la página tampoco sería apta. Se dejó sin marcar, y una prueba lo comprueba. Solo tendría sentido si se publica una página dedicada al vídeo, con título, descripción y fecha reales.

#### G. Archivos sin uso en `public/` (no se borró nada)

> **Decisión:** mantener todos los archivos por ahora, incluido `video_old.mp4`.

Se buscó cada archivo en el código (rutas literales, nombres y plantillas dinámicas) y en el HTML de 10 páginas de producción. **Ninguno está referenciado.** Sin embargo, están publicados, así que pueden estar enlazados desde correos, presentaciones o redes, y eso no se puede comprobar desde el código.

| Archivo(s) | Tamaño | Propuesta |
|---|---|---|
| `video_old.mp4` | 24,2 MB | Mover fuera de `public/` (conservar como recurso de marketing) |
| `final.mp4` | 1,2 MB | Ídem |
| `images/ceo1.png` | 2,0 MB | Versión anterior del retrato del fundador. Conservar fuera de `public/` |
| `images/tree_cans.png` | 1,8 MB | Composición de latas: **útil para marketing**. Mover a una carpeta de recursos |
| `images/IMG_0541-1_JPG.jpg`, `IMG_4552-2_JPG.jpg`, `PHOTO-2026-04-10-09-57-35.jpg` | 55–65 KB c/u | Ídem (fotos de producto; una es la lata «Pump») |
| 6 × `images/Screenshot 2026-04-22 …png` | 75–157 KB c/u | Capturas (premios del S7, registro de marca, mapa). Mover a documentación interna |
| 12 × `images/vt*.webp`, `google_maps_pin_icon.png`, `transparent.png` | < 7 KB c/u | Eliminar tras confirmar |

**No se borró ni movió nada**, como se pidió. Antes de retirarlos de `public/`, confirmar con marketing que no hay enlaces externos.

#### H. Otras decisiones que siguen abiertas

Perfiles sociales oficiales (`sameAs`), entidad legal, Google Business Profile (hoy **no elegible**, ver la guía de GSC §12) y la aplicación de la propuesta de nginx.

### 17.3 Video: estrategia de preload

Se mantiene `preload="auto"`:
1. Con `autoplay` el navegador descarga el video de todos modos.
2. En Lighthouse, bloquear `video.mp4` por completo **no cambió** el LCP simulado (5,19 s contra 5,12 s), así que el video no es el cuello de botella del LCP.
3. El póster cubre la espera visual.

Retrasar la carga del video hasta después del evento `load` liberaría ancho de banda en conexiones lentas, pero cambia cuándo empieza a moverse el hero. Si se quiere probar, es una decisión visual.

### 17.4 Rendimiento antes y después

**Condiciones.** Las dos versiones se midieron en la misma máquina, con la build de producción (`next start`) y Chrome headless, en ejecuciones consecutivas. Para comparar «antes» se restauró la build anterior y el video original, y después se volvió a la nueva. Lighthouse 12, mediana de 5 ejecuciones (devtools: 3).

**1) Lighthouse con throttling real (devtools: CPU ×4, 150 ms RTT, 1,6 Mbps). Mobile, es la medición más representativa:**

| Ruta | Rendimiento | LCP | FCP | Elemento LCP (después) |
|---|---|---|---|---|
| `/en` | 60 → **84** | 8,76 s → **3,59 s** | 2,21 → 2,17 s | H1 del hero |
| `/es` | 60 → **83** | 9,03 s → **3,60 s** | 2,22 → 2,19 s | párrafo del hero |
| `/en/ingredients` | 79 → **83** | 4,34 s → **3,96 s** | 2,17 → 2,16 s | H2 de la sección siguiente |
| `/en/performance` | 81 → **82** | 4,49 s → **4,04 s** | 2,04 → 2,02 s | H2 de la sección siguiente |

**2) Chrome real con throttling (PerformanceObserver, CPU ×4, 4G lento), `/en` mobile:** el H1 se pinta a **≈ 6,9 s → 2,16 s** (mediana; FCP ≈ 1,2–1,7 s).

**3) Lighthouse simulado (Lantern, el método por defecto y el de PageSpeed Insights), contra `localhost`:**

| Ruta | Mobile: rendimiento / LCP | Desktop: rendimiento / LCP |
|---|---|---|
| `/en` | 82 → 82 / 5,06 → 4,95 s | 97 → **99** / 1,21 → **0,97 s** |
| `/es` | 82 → 82 / 5,05 → 4,95 s | 97 → **99** / 1,20 → **0,97 s** |
| `/en/ingredients` | 92 → **95** / 3,34 → **2,89 s** | 99 → **100** / 0,91 → **0,69 s** |
| `/en/performance` | 93 → 93 / 3,26 → 3,27 s | 99 → **100** / 0,93 → **0,71 s** |

Peso de la Home: 5 410 → 5 271 KB (−139 KB, el audio). CLS 0 en todas las rutas. TBT sin cambios.

**Por qué el simulado mobile de la Home casi no cambia.** Contra `localhost`, la latencia es cero y todo el JavaScript se ejecuta antes del primer fotograma. En la traza de Lighthouse, el LCP observado ocurre a 0,63 s, igual que el FCP, pero Lantern coloca la hidratación completa antes del LCP y lo estima en ~5 s. Por eso ahora elige el logo del navbar como elemento LCP. Bloquear el video no cambia esa cifra. Es un artefacto de medir en local: en producción, con latencia real, el simulado debería acercarse a las mediciones 1) y 2). **Pendiente de validar** con PageSpeed Insights después del despliegue: hoy la cuota anónima de la API está agotada (§9).

**Objetivo de 2,5 s en mobile.** Con la versión implementada, el LCP del Home es **2,16 s en Chrome real** y **3,59 s en Lighthouse con throttling devtools**. Para bajar de 2,5 s también en esta medición, más conservadora, hace falta la variante B o C (§17.2-D). En Ingredients y Performance, el LCP mobile pasa a ser un H2 de la sección siguiente al hero, que sigue animado con `whileInView` (framer) y depende de la hidratación. **Siguiente paso propuesto**, a aprobar porque toca animaciones de scroll: dar a ese H2 el mismo tratamiento si está dentro del primer viewport.

### 17.5 Pruebas automatizadas: resultados

`npm run test:seo` (Playwright Test 1.62.1, Chromium). Se ejecuta sobre la build de producción local y la arranca sola si no está en marcha. Resultados de la **versión final**, después de aplicar las decisiones de §17.10:

| Proyecto | Pruebas | Resultado (local, rama) |
|---|---|---|
| `seo` (HTTP, sin JS) | 42 | **42 superadas**. Cubre: <ul><li>sitemap: 14 URLs con 200 y hreflang</li><li>image-sitemap: 14 imágenes únicas, cada una 200 con Googlebot-Image y presente en el HTML</li><li>robots: sin `Host` ni `Disallow`</li><li>metadata y canonical de las 14 páginas, y hreflang recíproco</li><li>JSON-LD: referencias `@id` resueltas, sin precios, reviews, `sameAs` ni `parentOrganization`, sin `inLanguage` en Product</li><li>**`Organization.logo`**: PNG cuadrado ≥ 112 px y accesible</li><li>12 URLs de Wix → 410 con `noindex`; 5 imágenes renombradas → 308 → 200; 5 recursos inexistentes → 404</li><li>todos los enlaces internos resueltos</li><li>**«Contact» del footer = `mailto:`**</li><li>**foto del hero de Performance servida con `next/image` y ALT EN/ES**</li><li>todas las URLs de `next/image` (src y srcset) → 200 `image/*` con Googlebot-Image</li><li>selector de idioma rastreable sin JS</li></ul> |
| `desktop` + `mobile` (navegador) | 23 × 2 | **46 superadas**. Cubre: <ul><li>13 rutas **sin ningún error de consola ni 404** (ya no se filtra ninguno) y con todas las imágenes visibles cargadas</li><li>H1 visible con JavaScript desactivado</li><li>`prefers-reduced-motion` sin errores de hidratación</li><li>video (muted, loop, inline y póster)</li><li>**juego de iconos oficial** (favicon distinto del de Next, iconos de 192 y 512, Apple touch de 180)</li><li>**foto de Performance**: visible en desktop y no descargada en mobile</li><li>**la waitlist no confirma registros no guardados**</li><li>menú mobile, cambio de idioma, enlace a la waitlist y marca visible</li></ul> |
| **Total** | **88** | **88 superadas** en 1,5 min, **sin fallos esperados** (`test.fail`): los tres problemas conocidos se resolvieron y sus pruebas ahora comprueban el comportamiento correcto. `tests/known-issues.ts` se eliminó |

**Diferencia entre pruebas locales, de producción y pendientes:**

| Ámbito | Qué se validó | Resultado |
|---|---|---|
| **Local** (build de producción de la rama, `localhost:3100`) | Suite completa (88), Lighthouse simulado y devtools, 28 capturas comparativas, `tsc`, `eslint` y `next build` | Todo correcto (§17.8 y §17.10) |
| **Producción actual** (`https://www.nitricx.com`, todavía con `main`) | Proyecto `seo` en modo lectura (`BASE_URL=https://www.nitricx.com`), cabeceras HTTP y HTML público | Línea base sin los cambios (sin sitemap ni robots, URLs de Wix en 404, sin redirecciones de imágenes): fallos esperados. El servidor responde `Server: nginx` y `X-Powered-By: Next.js`. Los DNS muestran correo en Google Workspace (§17.10-4) |
| **Pendiente** (requiere despliegue o acceso) | <ul><li>Repetir `BASE_URL=https://www.nitricx.com npm run test:seo` tras el despliegue: debe dar **88/88**</li><li>PageSpeed Insights y CrUX en producción</li><li>Prueba de resultados enriquecidos y Schema Markup Validator sobre las URLs públicas</li><li>Verificación de nginx (paso E de la propuesta)</li><li>Correo de prueba a `management@nitricx.com`</li><li>Todos los pasos de Search Console</li></ul> | — |

### 17.6 Correcciones a la guía de Search Console

[`GOOGLE_SEARCH_CONSOLE_GUIDE.md`](GOOGLE_SEARCH_CONSOLE_GUIDE.md) se revisó contra la documentación vigente, con citas y enlaces:
- **Google Imágenes**: el informe de rendimiento agrupa por **página de destino**, no por URL del archivo. Se miden impresiones y clics de Home, Ingredients y Performance con el tipo de búsqueda «Imagen», y se complementa con 7 búsquedas manuales de marca y sabores.
- **Indexación**: Google aplica un límite diario de solicitudes, pero **no publica una cifra fija**. Se eliminó «unas 10 al día».
- **404 y 410**: los dos son válidos para retirar URLs, y no hay garantía de que el 410 sea más rápido.
- **Eliminación temporal**: se puede pedir **sin esperar** si hay un problema de identidad de marca. Oculta el resultado unos 6 meses.
- **Objetivos frente a resultados**: las cifras de seguimiento se presentan como objetivos orientativos, no como garantías.
- **Google Business Profile** (nueva §12): según los requisitos vigentes, una marca online sin atención presencial **no es elegible**.
- **`Host`**: se eliminó de robots.txt y ya no aparece en este informe.
- **Validación**: se añadió la ejecución de las pruebas contra producción en la §0.

### 17.7 nginx

[`nginx-seo-proposal.conf`](nginx-seo-proposal.conf) se reescribió como un **procedimiento completo**, preparado pero **no aplicado**:

| Requisito | Cobertura |
|---|---|
| HTTP y HTTPS · apex y www | Bloque 1: `:80`, apex y www → `https://www` con un solo 301. Bloque 2: HTTPS apex → `https://www` |
| Conservar path y query string | `return 301 https://www.nitricx.com$request_uri;` (`$request_uri` incluye la query). Se verifica con `?x=1` en el paso E |
| Certificados SSL | Se usa el certificado que ya sirve hoy `https://nitricx.com`. El paso A lista los nombres cubiertos (`certbot certificates` / `openssl … subjectAltName`). Se mantiene ACME HTTP-01 solo si la renovación lo usa |
| Imágenes y archivos estáticos | Los bloques del apex redirigen **todo** (incluidos `/images/*`, `/video.mp4`, `/_next/*`). En www, todo pasa a Next, que fija estados y `Cache-Control` |
| Sin bucles | El apex solo redirige hacia www; www nunca redirige por host; y la app solo redirige el apex si recibe `Host: nitricx.com`, lo que deja de ocurrir. Se comprueba con `curl -sIL --max-redirs 3` |
| Compatibilidad con la app | `proxy_set_header Host $host` y `X-Forwarded-*`. Las URLs de Wix siguen llegando a la app (410). Hay avisos de lo que no se debe añadir |
| Versión de nginx | `http2 on;` (≥ 1.25.1) o `listen 443 ssl http2;` (versiones anteriores), según `nginx -v` |
| Backup y rollback | Paso B: `tar` de `/etc/nginx` y copia `.bak` fuera de `sites-enabled`. Paso F: restaurar, `nginx -t` y `nginx -s reload`, en segundos y sin recompilar la app |
| Validación | Paso D: `nginx -t` antes de recargar. Paso E: matriz de `curl` y la suite `seo` contra producción |

Nada en el procedimiento supone pm2 ni systemd: se usa `nginx -s reload`, que funciona con cualquier gestor de servicios.

### 17.8 Resultado final de build, lint y TypeScript

Versión final, después de aplicar las decisiones de §17.10:

| | Antes de este hito | Después |
|---|---|---|
| `next build` (limpio, `rm -rf .next`) | ✔ | ✔ en **11 s**: 25 rutas estáticas, más `/robots.txt`, `/sitemap.xml`, `/image-sitemap.xml`, `/icon1.png`, `/icon2.png` y `/apple-icon.png` |
| `tsc --noEmit` | ✔ | ✔ (incluye `tests/` y `playwright.config.ts`) |
| `eslint` | 6 errores, 2 avisos | **0 errores, 0 avisos** |
| `npm run test:seo` | — (no existía) | **88/88**, sin fallos esperados |
| Errores de consola en las 28 capturas (14 rutas × 2 viewports) | 10 páginas con errores | **0** |

`next start` (y el servidor standalone del contenedor, §18) escribe `Error: Internal: NoFallbackError` en su log cuando recibe una URL inexistente de una ruta dinámica (por ejemplo `/es/blog/no-such-post` o `/video-missing.mp4`). Es una traza interna de Next.js. La respuesta es un **404 correcto**, como comprueban las pruebas, y no afecta a los visitantes.

### 17.9 Archivos de este hito

- **Modificados:**
  - `app/globals.css`, `app/robots.ts`, `app/favicon.ico`, `app/[lang]/performance/page.tsx`, `next.config.ts`
  - `components/sections/Hero.tsx`, `components/sections/FlavorScroll.tsx`, `components/sections/Waitlist.tsx`, `components/layout/Footer.tsx`
  - `components/pages/ingredients/IngredientsHero.tsx`, `components/pages/performance/PerformanceHero.tsx`, `components/pages/investors/InvestorsHero.tsx`, `components/pages/performance/LifestyleSection.tsx`
  - `components/pages/blog/posts/WhyS7Works.tsx`, `components/pages/blog/posts/FunctionalBeverageMarket.tsx`
  - `lib/seo/jsonld.ts`, `lib/seo/legacy.ts`, `lib/seo/images.ts`
  - `public/video.mp4`, `package.json`, `package-lock.json`, `.gitignore`
  - `docs/audits/NITRICX_SEO_OPTIMIZATION_REPORT.md`, `docs/audits/GOOGLE_SEARCH_CONSOLE_GUIDE.md`, `docs/audits/nginx-seo-proposal.conf`
- **Nuevos:**
  - `app/icon1.png`, `app/icon2.png`, `app/apple-icon.png`
  - `public/images/brand/nitricx-logo.png`, `public/images/performance/nitricx-endurance-cyclist-mountain-road.jpg`, `public/video-poster.webp`
  - `components/ui/reveal.ts`, `playwright.config.ts`
  - `tests/README.md`, `tests/helpers.ts`, `tests/seo/{sitemaps,metadata,jsonld,http-status,crawlability}.spec.ts`, `tests/e2e/{identity,navigation}.spec.ts`
  - `docs/audits/WAITLIST_AUDIT.md`, `docs/audits/brand-proposals/**`, `docs/audits/screenshots/performance-hero-photo-options.jpg`, `docs/audits/screenshots/performance-hero-final-desktop.jpg`
- **Eliminado:** `tests/known-issues.ts`. Lo creé en este mismo hito y ya no tiene entradas.
- **Fuera del repositorio:** `NITRICX/source/backup/video.original-with-audio.mp4`
- **Sin tocar, por decisión:** los recursos sin uso de `public/` (§17.2-G), incluido `video_old.mp4`.
- Revisión: `git status` y `git diff main`. Los archivos nuevos están marcados con *intent-to-add*.

### 17.10 Cierre del hito: decisiones aplicadas (2026-12-04)

| # | Decisión | Aplicación | Verificación |
|---|---|---|---|
| 1 | **Logo y favicon: opción A** (insignia azul original) | Ver detalle 1 | Pruebas `identity` y `jsonld` |
| 2 | **Foto de Performance: opción 3** (ciclista en carretera de montaña, `video.mp4` · 7 s) | Ver detalle 2 | Pruebas `crawlability` (HTML y ALT) y `navigation` (desktop sí, mobile no); [captura final](screenshots/performance-hero-final-desktop.jpg) |
| 3 | **H1 del Home sin el retardo de 0,4 s**, con el mismo fundido y desplazamiento | `Hero.tsx`: el H1 empieza en 0 s. Eyebrow, párrafo y botones sin cambios (0,2 / 0,8 / 1 s). Video y póster sin cambios | Mediciones abajo |
| 4 | **Contact → `mailto:`** si la dirección es válida y pública | Aplicado. Ver detalle 4 | Prueba `crawlability` |
| 5 | **Waitlist** como hito propio. No confirmar registros no guardados | El formulario ya no muestra éxito sin almacenamiento real. Auditoría y recomendación en [`WAITLIST_AUDIT.md`](WAITLIST_AUDIT.md) | Prueba `navigation` |
| 6 | **Datos estructurados**: mantener Product; sin `parentOrganization`, `VideoObject` ni datos comerciales | Sin cambios salvo `Organization.logo` | Prueba `jsonld` (claves prohibidas) |
| 7 | **Recursos públicos sin uso**: mantenerlos | No se eliminó ni movió nada | — |

**1. Logo y favicon**
- `app/favicon.ico` (16/32/48), `app/icon1.png` (192), `app/icon2.png` (512) y `app/apple-icon.png` (180, fondo opaco). Son los archivos de la propuesta A, sin modificar.
- Logo con URL estable: `https://www.nitricx.com/images/brand/nitricx-logo.png` (239×239).
- JSON-LD: `Organization.logo` es un `ImageObject` con `@id` `/#logo`, y `Brand.logo` lo referencia.
- Inventario: `brandLogo` en `lib/seo/images.ts`. No figura en el sitemap de imágenes porque no es una imagen de contenido.
- La cabecera mantiene el logotipo de texto «NITRICX», sin cambios.

**2. Foto de Performance**
- `public/images/performance/nitricx-endurance-cyclist-mountain-road.jpg`: 1280×720, 116 KB, JPEG calidad 88 sin submuestreo de color. Se extrajo del fotograma exacto, sin retoque de contenido.
- Se sirve con `next/image` (`fill`, `sizes="50vw"`, carga diferida).
- ALT EN «Endurance cyclist riding a road bike along a mountain road» / ES «Ciclista de resistencia en bicicleta de ruta por una carretera de montaña».
- Añadida al sitemap de imágenes (`/en/performance` y `/es/performance`) y como `ImageObject` del WebPage de Performance. La imagen principal de la página sigue siendo la lata.
- Integración visual: se añadió un degradado vertical (`ink/50 → transparente → ink`) que funde el cielo con la cabecera y el borde inferior con la sección siguiente, más `brightness-90`. Se mantienen el degradado horizontal y la opacidad del 50 %.
- Mobile sin cambios: el bloque sigue oculto (`hidden lg:block`) y la imagen **no se descarga**.
- `IMG_3188_edited.jpg` ya no aparece en el código. Solo queda en las secciones históricas de este informe.

**3. Rendimiento del H1** (misma máquina y condiciones que §17.4)

| Medición | Antes del hito (framer) | Fundido CSS, retardo 0,4 s | **Final: retardo 0 s** |
|---|---|---|---|
| Lighthouse devtools mobile `/en` (CPU ×4, 150 ms RTT, 1,6 Mbps; mediana de 3) | 60 · LCP 8,76 s | 84 · LCP 3,59 s | **88 · LCP 2,47 s** ✔ < 2,5 s |
| Lighthouse devtools mobile `/es` | 60 · 9,03 s | 83 · 3,60 s | 82 · 3,57 s (el elemento LCP es el **párrafo**, que conserva su retardo de 0,8 s) |
| Lighthouse devtools mobile `/en/ingredients` · `/en/performance` | 79 · 4,34 s · 81 · 4,49 s | 83 · 3,96 s · 82 · 4,04 s | 82 · 3,98 s · 82 · 3,93 s (H2 de la sección siguiente) |
| Chrome real, CPU ×4, 4G lento (`/en`, mediana de 5) | ≈ 6,9 s | 2,16 s | 2,18 s |
| Lighthouse simulado desktop `/en/performance` | 0,93 s · 99 | 0,71 s · 100 | **0,66 s · 100** (el LCP ahora es la foto) |

**Corrección de §17.2-D:** la cifra de 1,69 s que se midió para la variante B **no se reproduce** en la build final. La investigación (`PerformanceObserver` y bloqueo selectivo de recursos) explica por qué:
1. El fundido CSS se ejecuta en el compositor. Chrome no registra el H1 como LCP cuando empieza a verse, sino en el **siguiente repintado** del elemento.
2. En el Home, ese repintado lo provoca la carga del subconjunto **cirílico** de la fuente Geist (14 KB, a ~2,1 s). Se descarga por el carácter «№» de «License №99382778» (sección de credenciales).
3. Si se bloquea esa fuente, el H1 no llega a ser LCP y el LCP queda en el logo del menú, en el primer pintado (~1,57 s).

Por eso el retardo del H1 apenas cambia el LCP de Chrome real. En Lighthouse devtools sí baja `/en` de 3,59 s a **2,47 s**. Visualmente, el título aparece 0,4 s antes. No se tocó el texto «№» porque es contenido.

**4. Contact: origen de `management@nitricx.com`**

| Comprobación | Resultado |
|---|---|
| Origen en el código | Commit inicial del sitio nuevo (`d4c85fb`, 2026-06-02, «Replace old site with new Nitricx site»), del propietario del repositorio, en `InvestorCTA.tsx` |
| Publicación actual | Visible en producción en `/en/investors` (4 apariciones). La página está enlazada desde el menú principal |
| Dominio de correo | `nitricx.com` tiene MX de **Google Workspace** (`aspmx.l.google.com` y alternativos) y SPF `include:_spf.google.com`. El dominio recibe correo |
| No verificable desde aquí | Que el **buzón** exista y se atienda. Comprobarlo exige enviar un correo, y no se envió ninguno |

Conclusión: es una dirección del dominio con correo operativo, y el propietario ya la publicó en el sitio. **Se aplicó** `mailto:management@nitricx.com` en el footer (EN «Contact» / ES «Contacto») con un `<a>` normal, porque `next/link` no se usa para `mailto:`. Desaparecen el 404 de `/{lang}/contact` y los errores de consola que provocaba su *prefetch*. **Antes del despliegue:** enviar un correo de prueba y confirmar que alguien atiende ese buzón como contacto general, no solo para inversionistas.

**Corrección adicional detectada en la validación visual:** con `prefers-reduced-motion`, el Home lanzaba **React error #418** (desajuste de hidratación). El error ya existía antes del hito. `FlavorScroll` usaba `useReducedMotion()` de framer, que en el cliente lee la media query desde el primer render, mientras que el servidor renderiza la versión animada. React descartaba el HTML del servidor y volvía a renderizar en el cliente. Se sustituyó por un `useSyncExternalStore` con valor de servidor `false`, el mismo patrón que el componente ya usa para `useIsDesktop`. La hidratación ahora coincide, y la versión apilada para movimiento reducido se aplica justo después, sin cambio visual. Una prueba lo cubre.

**Regresión visual.** Se comparó la versión final con la build anterior a las decisiones en las mismas 28 capturas:
- **Las 28 tienen la misma altura** y **21 son idénticas** píxel a píxel.
- Las diferencias se concentran en el hero de Performance desktop (la foto, es el cambio esperado) y en las zonas animadas por framer (partículas y `whileInView`), dentro del ruido medido en §17.1.
- 0 errores de consola y 0 respuestas ≥ 400 en las 28 capturas.

**Sitemap de imágenes:** 14 páginas, 32 entradas y **14 imágenes únicas** (antes 13 y 30): se añadió la foto de Performance en EN y ES.

**Pendiente para el diseñador:** sustituir los iconos y el logo por versiones exportadas del **vector original**. Basta con reemplazar los archivos en las mismas rutas: `app/favicon.ico`, `app/icon1.png`, `app/icon2.png`, `app/apple-icon.png` y `public/images/brand/nitricx-logo.png`. Hay que mantener el nombre y el formato del logo para conservar la URL estable, y actualizar `width`/`height` de `brandLogo` en `lib/seo/images.ts` si cambia el tamaño. Hoy la fuente mide 239 px, así que el icono de 512 está reescalado. Además, `icon2.png` pesa 246 KB: no se recomprimió porque la recompresión probada no era idéntica píxel a píxel, y se resolverá con la exportación desde el vector.

### 17.11 Checklist de preparación para producción

> **Aprobación final (2026-12-04):** el responsable aprobó el cierre del hito con todas las decisiones de §17.10. Además, aprobó que la waitlist quede deshabilitada temporalmente, mantener Product y seguir excluyendo `parentOrganization` y `VideoObject`. Los siguientes pendientes **no bloquean** el release: el LCP de `/es` (mejora futura), el logo vectorial (a la espera del diseñador) y el `NoFallbackError` del log de `next start` (la respuesta HTTP es un 404 correcto). Comandos exactos de despliegue, verificación y rollback: [`DEPLOY_RUNBOOK.md`](DEPLOY_RUNBOOK.md).

**Listo en la rama**
- [x] Sitemaps, robots (sin `Host`), metadata, canonical, hreflang y JSON-LD con `Organization.logo` validados (42/42 pruebas de rastreo)
- [x] URLs de Wix → 410; imágenes renombradas → 308; 404 reales
- [x] Logo y favicon oficiales (opción A); foto de Performance (opción 3) con `next/image`, ALT EN/ES y sitemap de imágenes
- [x] LCP: entrada del hero en CSS y H1 sin retardo (`/en` 2,47 s en Lighthouse devtools mobile)
- [x] Video sin audio (fotogramas idénticos) y con póster; original respaldado fuera del repo
- [x] Footer «Contact» → `mailto:management@nitricx.com`
- [x] La waitlist ya no confirma registros que no se guardaron
- [x] Error de hidratación con movimiento reducido corregido
- [x] `next build`, `tsc` y ESLint sin errores ni avisos; **88/88 pruebas, sin fallos esperados**
- [x] Guía de GSC y propuesta de nginx corregidas; procedimiento de despliegue sin suposiciones sobre el servidor

**Antes del despliegue**
- [ ] Enviar un correo de prueba a `management@nitricx.com` y confirmar quién lo atiende
- [ ] Revisión final del diff (`git diff main`) por parte del responsable
- [x] Commit y PR #3 de `feat/seo-optimization` → `main` (`79c1dfd` + segundo commit de infraestructura, §18)

**Despliegue** (requiere autorización)
- [ ] Merge del PR #3 (requiere autorización). Ojo: activará un despliegue Production en Vercel mientras no se desconecte (§18.5)
- [ ] [`DEPLOY_RUNBOOK.md`](DEPLOY_RUNBOOK.md) A–E: preparación, respaldo y tag de la imagen actual, reconciliación del árbol de trabajo, imagen candidata validada en `:3101` (88 por túnel SSH) y activación con `docker compose up -d --no-build --no-deps --force-recreate nitricx`
- [ ] `BASE_URL=https://www.nitricx.com npm run test:seo` → **88/88** (runbook F)
- [ ] Comprobar el favicon en una pestaña nueva y el logo en `https://www.nitricx.com/images/brand/nitricx-logo.png`
- [ ] PageSpeed Insights (mobile y desktop) de `/en`, `/en/ingredients` y `/en/performance`; anotar los valores
- [ ] Prueba de resultados enriquecidos y Schema Markup Validator sobre `/en`, `/es/ingredients` y un artículo (Organization con `logo`)

**Después del despliegue** (requiere autorización y acceso)
- [ ] nginx: pasos A–F de la propuesta
- [ ] Search Console: verificación TXT (DNS), sitemaps (14 páginas y 14 imágenes únicas), inspección y seguimiento (guía de GSC)

**Hitos independientes (fuera de este release)**
- [ ] Waitlist con almacenamiento real: proveedor, política de privacidad y doble opt-in ([`WAITLIST_AUDIT.md`](WAITLIST_AUDIT.md))
- [ ] Logo e iconos exportados del vector original del diseñador
- [ ] Recursos sin uso de `public/`: decidir más adelante (§17.2-G); por ahora se mantienen

---

## 18. Infraestructura AWS: configuración Docker versionada y runbook manual (2026-12-04)

El responsable verificó directamente el servidor de producción. Al migrar de Vercel a AWS (2026-10-06), los archivos Docker se crearon en el servidor y nunca se subieron a GitHub. Por eso este informe no encontraba la configuración de despliegue y §14 suponía un `next start`. Este bloque corresponde al segundo commit del PR #3: `chore(deploy): version AWS Docker configuration and manual deployment runbook`.

### 18.1 Infraestructura real

AWS EC2 (usuario `ubuntu`), directorio `/opt/nitricx/app` con `main` @ `29d318b`.

| Elemento | Valor |
|---|---|
| Docker Compose | 2.40.3 · proyecto `app` · servicio `nitricx` |
| Contenedor / imagen | `nitricx-web` / `app-nitricx` |
| Puerto | `127.0.0.1:3001→3000` |
| Política de reinicio y volúmenes | `unless-stopped`, sin volúmenes |
| Next.js | standalone |
| Proxy y TLS | nginx + Let's Encrypt |

El servidor aloja otros proyectos y contenedores. **Decisión de arquitectura:** mantener la infraestructura y desplegar a mano (GitHub → `git pull` → Docker Compose). **No** se usan GitHub Actions, CI/CD, pm2, systemd, Kubernetes, ECR, GHCR ni otros servicios de AWS.

### 18.2 Archivos incorporados al repositorio

| Archivo | Estado frente a producción |
|---|---|
| `Dockerfile` | **Idéntico** al del servidor: multi-etapa `node:24-alpine` (`deps` → `builder` → `runner`), standalone, usuario `nextjs`, `CMD node server.js` |
| `docker-compose.yml` | **Idéntico** al del servidor |
| `.dockerignore` | Las **9 entradas originales se conservan**. Se **añaden** exclusiones de: `docs`, `tests`, `playwright.config.ts`, `test-results`, `playwright-report`, `.claude`, `CLAUDE.md`, `AGENTS.md`, configuración de editores, `vercel.json` y `.vercel`, `*.tsbuildinfo` y archivos temporales o de respaldo (`*.log`, `*.tmp`, `*.bak`, `*.orig`, `*.swp`, `backup`, `backups`, `.DS_Store`, `Thumbs.db`). Antes se verificó que ningún archivo de `app/`, `components/`, `lib/`, `proxy.ts` ni de la configuración importa nada excluido: solo hay menciones en comentarios. El contexto de construcción contiene lo necesario (`package*.json`, configuración, `app/`, `components/`, `lib/` y `public/`) |
| `next.config.ts` | Añade `output: "standalone"`, el único cambio local del servidor. **Conserva** `poweredByHeader: false`, las cabeceras `Cache-Control` de `/images`, `/video.mp4`, `/video-poster.webp` y `/og-image.jpg`, y las 13 redirecciones 308 de imágenes renombradas |

La build genera `.next/standalone/server.js` (con `node_modules` mínimos que incluyen `next`, `react` y `sharp`) y `.next/static`. `next start` sigue funcionando en local con un aviso de Next.js. La validación equivalente a producción es la de Docker (§18.3).

### 18.3 Validación con Docker, el mismo mecanismo que producción

Docker Desktop 29.5.3 y Compose v5.1.4 en local (Windows).

| Comprobación | Resultado |
|---|---|
| Contexto de construcción | Construir desde la carpeta de OneDrive falla (`invalid file request`): los archivos son *reparse points* de OneDrive. Es una limitación **solo de esta estación de trabajo**. Se construyó desde una copia fuera de OneDrive con exactamente los archivos que entrega Git (`git ls-files -co --exclude-standard`), equivalente al checkout del servidor. Contexto: 61 MB |
| `docker build` con el `Dockerfile` de producción y `NEXT_PUBLIC_SITE_URL=https://www.nitricx.com` | ✔ en 103 s. Imagen de 420 MB |
| Contenedor temporal `nitricx-web-candidate` en `127.0.0.1:3101` (nombre y puerto distintos de producción) | ✔ `Ready`; responde 200 |
| Usuario del proceso | ✔ **no root**: `uid=1001(nextjs)`. Su grupo primario es `nogroup`, porque `adduser --system` no lo asigna. Los archivos son `nextjs:nodejs`. No se cambió para no alterar la arquitectura que funciona |
| Servidor standalone | ✔ `node server.js` (`next-server v16.2.6`); `public/` y `.next/static` servidos |
| `sharp` en Alpine | ✔ `@img/sharp-linuxmusl-x64`, sharp 0.34.5, libvips 8.17.3 |
| `next/image` | ✔ la foto de Performance (JPEG de 116 KB) se sirve como **WebP de 33,8 KB** con `Accept: image/webp`, y como JPEG sin él. La caché `.next/cache/images` se puede escribir (44 MB tras la suite). Es efímera, porque no hay volúmenes, y se regenera tras cada release |
| **Suite completa contra el contenedor** (`BASE_URL=http://127.0.0.1:3101`) | ✔ **88/88** en 1,7 min (42 de rastreo y 23 × 2 de navegador) |
| Cabeceras y rutas | ✔ sin `X-Powered-By`; `Cache-Control` correcto; sitemap 14 URLs; image-sitemap 14 imágenes; favicon y Apple icon 200; `/images/ceo.png` → 308; `/services` → 410; `Host: nitricx.com` → 308 `https://www.nitricx.com/…` |
| Logs | Solo `NoFallbackError` ante URLs inexistentes: pendiente conocido y no bloqueante, con 404 correcto |
| Simulación de Compose (proyecto `app`) | ✔ `docker compose config --images` → `app-nitricx`. **Activación:** se etiquetó la candidata como `app-nitricx:latest` y se ejecutó `up -d --no-build --no-deps --force-recreate nitricx`: el contenedor corrió con la imagen candidata en `127.0.0.1:3001`. **Rollback:** se volvió a etiquetar una imagen distinta como `latest` y se repitió el mismo comando: el contenedor pasó a esa imagen sin construir nada |
| Limpieza | Se eliminaron los contenedores e imágenes de prueba locales. No se tocó ningún otro contenedor |

**No validado todavía:** la construcción en el propio EC2 (arquitectura y espacio del servidor). El runbook (paso D) la valida **antes** de activar, con un contenedor candidato en `127.0.0.1:3101` y la suite completa a través de un túnel SSH.

### 18.4 Runbook de despliegue manual

Reescrito por completo: **[`DEPLOY_RUNBOOK.md`](DEPLOY_RUNBOOK.md)**.

| Paso | Contenido |
|---|---|
| A. Preparación | Solo lectura: remoto, rama, commit, `git status` (4 líneas esperadas), Compose, contenedor, imagen, inventario de los demás contenedores, disco y puerto libre para la candidata |
| B. Respaldo | Los 4 archivos con `SHA256SUMS`, el commit, el ID exacto de la imagen en ejecución y un **tag `app-nitricx:rollback-29d318b-<fecha>`**. Todo fuera del árbol de trabajo |
| C. Reconciliación | 1. Verificar que no hay otros cambios. 2–3. Comprobar los respaldos. 4. `git restore` **solo** de `next.config.ts`. 5. Mover a `$BK/worktree-moved/` **solo** los 3 archivos Docker. 6. `git pull --ff-only` después del merge. 7. Confirmar que los 4 archivos están versionados. 8. Confirmar `standalone` y comparar con los respaldos. 9. `git status` vacío. También incluye cómo volver atrás sin pérdida si el *pull* falla. Sin `reset --hard`, `clean` ni `stash` |
| D. Candidata | `docker build -t app-nitricx:candidate-<sha>` con `nitricx-web` sirviendo tráfico. Contenedor temporal en `:3101`, comprobaciones con `curl` y suite completa por túnel SSH |
| E. Activación | Etiquetar la candidata como `app-nitricx:latest` y `docker compose up -d --no-build --no-deps --force-recreate nitricx`. Prohibido `down` y `prune`. Unos segundos de 502 durante la recreación |
| F. Validación | Contenedor, puerto 3001, logs, HTTP local y HTTPS público, `BASE_URL=https://www.nitricx.com npm run test:seo` (88), matriz `curl` (incluido `next/image` WebP) y comprobaciones manuales |
| G. Rollback | **G.1 contenedor, inmediato y sin recompilar:** etiquetar la imagen de respaldo como `latest` y `up --no-build`. **G.2 código:** revertir el merge en GitHub, como procedimiento separado |
| H. Limpieza | `docker image rm` solo de los tags de NitricX, nunca `prune` |

### 18.5 Vercel (infraestructura anterior)

- **Integración:** la GitHub App de Vercel sigue activa (el repositorio no tiene webhooks). Crea despliegues *Preview* en ramas y PRs, y despliegues **Production en cada push a `main`**: el último, `29d318b`, del 2026-09-24. **El merge del PR #3 generará otro.**
- **Copia pública:** `https://nitrix-landing.vercel.app` responde **200** con el sitio, aunque con `canonical` hacia `https://www.nitricx.com`. Las demás URLs de Vercel piden inicio de sesión.
- **Check del PR #3:** el check «Vercel» del PR #3 aprobó la build, pero **no valida producción**.
- **Restos en el repositorio:** `vercel.json`, la rama `deploy/vercel` (histórica, anterior a `main`), `.vercel` en `.gitignore` y la plantilla del README, ya sustituida por la sección de infraestructura.
- **Desconexión (instrucciones, sin ejecutar):** Vercel → proyecto `nitrix-landing` → *Settings → Git → Disconnect*. Afecta solo a ese proyecto. La alternativa desde la GitHub App solo si su acceso está en «Only select repositories». Después, con autorización: proteger o retirar la copia pública, comprobar los dominios del proyecto en Vercel, eliminar `vercel.json` y decidir qué hacer con `deploy/vercel`. Detalle en el runbook, sección I.
- No se eliminaron proyectos, dominios, ramas ni integraciones. No se añadió GitHub Actions.

### 18.6 Documentación permanente

- `README.md`: se sustituyó la plantilla de create-next-app por una sección de **infraestructura y despliegue**. Cubre la arquitectura (EC2, Compose, puerto, nginx, directorio), el procedimiento manual, el rollback y la ausencia intencionada de GitHub Actions, con enlace al runbook.
- `CLAUDE.md`, el contexto que carga Claude Code: infraestructura, política de despliegue, comandos prohibidos en el servidor compartido, validación (incluida la de Docker) y reglas de contenido.
- `tests/README.md`: ejecución de la suite contra el contenedor standalone y la solución para OneDrive.
- `nginx-seo-proposal.conf`: el upstream real (`127.0.0.1:3001`) sustituye al marcador de posición.
- §14 y §15 de este informe: actualizados al procedimiento Docker.

### 18.7 Validación final del segundo commit

| Comprobación | Resultado |
|---|---|
| `next build` (limpio, con `output: "standalone"`) | ✔ en 11 s; genera `.next/standalone/server.js` y `.next/static` |
| `tsc --noEmit` | ✔ |
| ESLint | ✔ 0 errores, 0 avisos |
| `npm run test:seo` en local (`next start`) | ✔ **88/88** |
| `npm run test:seo` contra el **contenedor Docker standalone** | ✔ **88/88** |
| Docker build y ejecución | ✔ (§18.3) |
| Construcción en EC2, despliegue y producción | **Pendiente**: requiere merge y autorización (runbook A–F) |
