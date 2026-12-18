# SEO-002: Fundador y entidad corporativa

| | |
|---|---|
| Rama | `feat/founder-corporate-seo` (creada desde `main` en `998947d`, que incluye TM-001 #4 y DOC-001 #5) |
| Fecha | 2026-12-16 / 17 (revisión final 2026-12-17, §13) |
| Estado | Implementado y validado (local y contenedor Docker candidato). Commit, push y PR autorizados el 2026-12-17. **Sin merge ni despliegue** |
| Alcance | About EN/ES, JSON-LD (Person / Organization / Brand / AboutPage / ImageObject), footer del trademark, uso de NITRICX™, inventario gráfico de la marca, pruebas y auditoría de Search Console |

---

## 1. Auditoría inicial

### 1.1 Preflight

| Comprobación | Resultado |
|---|---|
| Rama de partida | `feat/documents-center`, working tree limpio |
| `git fetch origin` | `origin/main` avanzó a `998947d` (merge de #5, DOC-001) |
| TM-001 en `main` | Sí: `df80d31` y el merge #4 `821f84d` |
| DOC-001 en `main` | Sí: `2fdbcac` y el merge #5 `998947d` |
| Cambios ajenos | Ninguno |
| Actualización de `main` | `git merge --ff-only origin/main` (sin `reset --hard`) y después `git switch -c feat/founder-corporate-seo` |

### 1.2 Producción frente a código (2026-12-16, solo peticiones GET)

- `https://www.nitricx.com` sirve el mismo contenido que `main`. Están desplegados el footer de TM-001, el texto legal de Credentials y Documents con `noindex, follow`.
- `/en/about` y `/es/about` tenían el título «About NitricX — The Mastermind Behind the Formula» y un `WebPage` con `about → #brand`.
- El grafo de todo el sitio tenía **Organization (NitricX), Brand, Person y WebSite**, con `@id` estables. Se confirmó lo que decía la revisión anterior.
- **No existía ningún nodo para Palumbo Arosemena Holdings LLC.** El nombre solo aparecía en el texto visible: About, footer, Credentials, Ingredients y FormulaSection.

### 1.3 Expediente USPTO, re-verificado el 2026-12-16

Fuente: registro TSDR oficial (`tsdr.uspto.gov/statusview/sn50255598`, HTML estático, HTTP 200).

| Campo | Valor oficial |
|---|---|
| Marca | NITRICX (caracteres estándar) |
| **US Serial Number** | **50255598**. El número lo identifica expresamente como serial de solicitud. Que empiece por «50» no lo convierte en una referencia interna |
| Fecha de presentación | Dec. 07, 2026 |
| Estado | LIVE/APPLICATION/Awaiting Examination («New application awaiting assignment to an examining attorney») |
| Clase | 032, «Sports drinks» |
| Base | 1(b) *intent to use*. No se declara uso en comercio |
| Solicitante | Palumbo Arosemena Holdings |
| Tipo de entidad | LIMITED LIABILITY COMPANY |
| Estado de constitución | **WYOMING** |
| Domicilio del solicitante | **Doral, Florida** (el expediente incluye la dirección completa, que no se publica en el sitio) |

Conclusión: el serial, el estado y la clase que figuran en `lib/trademark.ts` son correctos. Wyoming es **la jurisdicción de constitución, no la ubicación de las operaciones**, porque el expediente da un domicilio en Florida.

---

## 2. Funcionalidades SEO que ya existían

- `lib/seo/jsonld.ts`: grafo de todo el sitio con `#organization`, `#brand`, `#founder`, `#website` y `#logo`. También genera WebPage, BreadcrumbList, ImageObject, Product por sabor y BlogPosting.
- `lib/seo/metadata.ts` y `pages.ts`: title, description, canonical autorreferente, hreflang recíproco con `x-default`, Open Graph, X Card y robots por página.
- `sitemap.xml` con 14 URLs y alternates, `image-sitemap.xml` y `robots.txt` sin `Disallow`.
- 410 para las URLs heredadas de Wix, 308 para las imágenes renombradas y 301 de apex/http → `https://www`.
- `lib/trademark.ts` como fuente única del estado de la marca.
- Investors con `noindex`, Documents con `noindex, follow` y el PDF con `X-Robots-Tag: noindex`.
- Pruebas: Playwright `seo`, `desktop` y `mobile`, 126 en total antes de este ticket.

No se ha sustituido nada de lo anterior. SEO-002 lo amplía.

---

## 3. Recomendaciones descartadas y motivos

| Recomendación | Decisión | Motivo |
|---|---|---|
| `parentOrganization` / `subOrganization` entre NitricX y la LLC | **Descartada** | `CLAUDE.md` exige aprobación expresa para `parentOrganization`. Además, no hay documentación de la estructura de propiedad, y declararla sería inventarla. La relación se expresa con hechos verificables: la LLC es la solicitante de la marca (`brand`) y la entidad de la que Giovanni es Founder & Principal (`founder` / `worksFor`) |
| `legalName: "Palumbo Arosemena Holdings LLC"` en el Organization «NitricX» | **Descartada** | Mezclaría la marca comercial con la entidad legal, que es justo lo que el ticket pide diferenciar. `legalName` se declara en el nodo propio de la LLC |
| `address`, `location`, `foundingLocation` o `areaServed` con Wyoming | **Descartada** | Wyoming es la jurisdicción de constitución. `foundingLocation` o `address` lo presentarían como un lugar físico. El domicilio de Doral (FL) consta en TSDR, pero su publicación en el sitio no está aprobada. Wyoming se menciona solo en `description`, como «organized in Wyoming» |
| `sameAs` (LinkedIn y perfiles corporativos) y `alternateName` «Giovanni Carlo Palumbo Vargas» | **Pendiente** | Aún no están confirmados. Las listas `FOUNDER.alternateNames`, `FOUNDER.sameAs` y `LEGAL_ENTITY.sameAs` ya existen en `lib/seo/entities.ts`. Vacías no se emiten, así que no se publica ningún placeholder |
| Tipo `ProfilePage` para About | Descartada | Google reserva `ProfilePage` para páginas centradas en una sola persona o creador. About habla de NitricX y de su fundador, así que `AboutPage` es más preciso y mantiene la prioridad de la marca |
| `knowsAbout` con la lista «Areas of Expertise» | Descartada | Reforzaría el posicionamiento personal, que no es la prioridad. Además, incluye afirmaciones profesionales (IPO, SPAC) que no se han verificado para estructurarlas |
| Foto del fundador como imagen de Open Graph | Descartada | Es un retrato de 1122×1402. Las tarjetas de 1.91:1 lo recortan y cortarían el rostro. Se mantiene `og-image.jpg` (1200×630), coherente con el sitio y con la prioridad de la marca |
| Convertir el nombre del fundador en H1 | Descartada | El ticket no lo exige y cambiaría el hero aprobado. En su lugar, el retrato y la placa con el nombre pasan a ser `<figure>` + `<figcaption>` (sin cambio visual) |
| Enlace al expediente USPTO en el footer | Retirado | El texto aprobado del footer simplificado no lo incluye. El enlace, el serial y el estado se conservan en Credentials (home), Ingredients, Investors y el texto legal |
| Referencias a Palumbo Corporate Strategies | No incorporadas | Falta autorización. La prueba `LEAKS` sigue bloqueándolas en el HTML público |

---

## 4. Cambios implementados

### 4.1 About EN/ES: metadata

| | EN | ES |
|---|---|---|
| Title | About NitricX \| Giovanni Carlo Palumbo, Founder | Sobre NitricX \| Giovanni Carlo Palumbo, fundador |
| Description | Meet Giovanni Carlo Palumbo, founder of NitricX, and discover the vision behind the functional sports beverage brand. | Conoce a Giovanni Carlo Palumbo, fundador de NitricX, y descubre la visión detrás de la marca de bebidas deportivas funcionales. |

- Se adoptaron **los textos propuestos sin cambios**. Ponen la marca primero y una sola vez, que es la regla que comprueba la prueba de títulos. Miden 47 y 48 caracteres de título y 117 y 128 de descripción, así que no se truncan en los resultados.
- Open Graph y X usan el mismo título y descripción. Se eliminó el override antiguo de `socialText.about` («The Mastermind…»). La imagen sigue siendo `og-image.jpg` (ver §3).
- Canonical, hreflang (`en`, `es`, `x-default → en`) y `index, follow` siguen igual. Ahora están cubiertos por una prueba específica.
- ALT de la foto: «Giovanni Carlo Palumbo — Founder and Principal, NitricX» / «… Fundador y Director, NitricX». Es correcto y ahora sale de una sola fuente (`founderImage` en `lib/seo/images.ts`), que antes estaba duplicada en el componente.
- Jerarquía de encabezados: un H1 (el hero aprobado) y dos H2 (fundador y misión), con H3 para los pilares. El nombre queda asociado a la imagen mediante `figcaption`. No hay cambios visuales (ver las capturas).

### 4.2 JSON-LD

- **Nuevo nodo `#legal-entity`** (Organization): `name` y `legalName` «Palumbo Arosemena Holdings LLC». Su `description` dice que la LLC se constituyó en Wyoming y que es la solicitante del serial 50255598. Enlaza `brand → #brand` y `founder → #founder`, sin dirección ni URL.
- **Person `#founder`**: añade `worksFor → #legal-entity`. La imagen se toma de `founderImage` y el cargo de `FOUNDER.jobTitle`. `alternateName` y `sameAs` solo se emiten cuando estén confirmados.
- **About**: tipo `AboutPage` con `about → #organization`, `mainEntity → #founder` y `mentions → [#legal-entity, #brand]`.
- **ImageObject del retrato**: añade `about → #founder` y quita `creator → #organization`, porque no consta quién hizo la foto.
- **Home y demás páginas**: sin cambios. Su `WebPage` sigue con `about → #brand`, y hay una prueba que impide que la home se centre en el fundador.
- `lib/seo/entities.ts` es la nueva fuente única de la persona y de la entidad legal. `legalName` deriva de `TRADEMARK.owner`, y About y el footer leen esos mismos valores.

### 4.3 Footer (TM-001, refinado)

| EN | ES |
|---|---|
| NITRICX™ is a trademark of Palumbo Arosemena Holdings LLC. | NITRICX™ es una marca comercial de Palumbo Arosemena Holdings LLC. |

- La entidad coincide con el código, con el texto legal existente y con el TSDR (LLC de Wyoming). El TSDR registra el nombre sin el sufijo «LLC», pero con tipo LIMITED LIABILITY COMPANY, así que se mantiene la forma que ya se usaba (ver §9).
- `trademarkText.footer` sustituye a `footerStatus` y `footerSerial`. No se usa ®, ni «registered», ni el número anterior 99382778.
- **Credentials no cambia**: muestra «Trademark Application Pending», el serial 50255598 y el enlace al expediente oficial, y su texto legal mantiene el estado de solicitud en trámite.
- No se tocaron S7®, Bluava® ni las demás marcas de terceros.

### 4.4 Documents e Investors

No hubo cambios. El PDF, el catálogo, las rutas, `noindex`, `X-Robots-Tag` y la exclusión del sitemap están cubiertos por las pruebas de regresión de DOC-001, que pasan todas.

---

## 5. Relaciones entre entidades y JSON-LD final

```
                       WebSite #website ── publisher ──▶ Organization #organization «NitricX»
                                                              │ brand            │ founder
                                                              ▼                  ▼
                       Organization #legal-entity ── brand ──▶ Brand #brand      Person #founder
                       «Palumbo Arosemena Holdings LLC»                          «Giovanni Carlo Palumbo»
                              ▲   └──────────── founder ───────────────────────────▶ │
                              └──────────────────────────── worksFor ───────────────┘
AboutPage /{lang}/about: about → #organization · mainEntity → #founder · mentions → #legal-entity, #brand
ImageObject (retrato): about → #founder · primaryImageOfPage de AboutPage
```

Grafo generado para `/en/about`. El logo está resumido; el resto se puede ver completo en `evidence/SEO-002/generated-metadata-jsonld.json`.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": "https://www.nitricx.com/#organization", "name": "NitricX",
      "alternateName": ["Nitricx", "Nitric X", "NITRIC X"], "url": "https://www.nitricx.com/",
      "description": "NitricX is a plant-powered natural performance drink built around the S7® Blend. 12 oz slim cans in four flavors.",
      "logo": { "@id": "https://www.nitricx.com/#logo" }, "image": "https://www.nitricx.com/og-image.jpg",
      "brand": { "@id": "https://www.nitricx.com/#brand" }, "founder": { "@id": "https://www.nitricx.com/#founder" } },
    { "@type": "Brand", "@id": "https://www.nitricx.com/#brand", "name": "NitricX",
      "alternateName": ["Nitricx", "Nitric X", "NITRIC X"], "url": "https://www.nitricx.com/",
      "logo": { "@id": "https://www.nitricx.com/#logo" }, "image": "https://www.nitricx.com/og-image.jpg" },
    { "@type": "Person", "@id": "https://www.nitricx.com/#founder", "name": "Giovanni Carlo Palumbo",
      "jobTitle": "Founder & Principal", "url": "https://www.nitricx.com/en/about",
      "image": "https://www.nitricx.com/images/about/giovanni-carlo-palumbo-founder-nitricx.png",
      "worksFor": { "@id": "https://www.nitricx.com/#legal-entity" } },
    { "@type": "Organization", "@id": "https://www.nitricx.com/#legal-entity",
      "name": "Palumbo Arosemena Holdings LLC", "legalName": "Palumbo Arosemena Holdings LLC",
      "description": "Limited liability company organized in Wyoming, United States. Applicant for U.S. trademark application Serial No. 50255598 for the NITRICX mark.",
      "brand": { "@id": "https://www.nitricx.com/#brand" }, "founder": { "@id": "https://www.nitricx.com/#founder" } },
    { "@type": "WebSite", "@id": "https://www.nitricx.com/#website", "name": "NitricX",
      "alternateName": ["Nitricx", "Nitric X", "NITRIC X"], "url": "https://www.nitricx.com/",
      "inLanguage": ["en-US", "es"], "publisher": { "@id": "https://www.nitricx.com/#organization" } },
    { "@type": "AboutPage", "@id": "https://www.nitricx.com/en/about#webpage", "url": "https://www.nitricx.com/en/about",
      "name": "About NitricX | Giovanni Carlo Palumbo, Founder",
      "description": "Meet Giovanni Carlo Palumbo, founder of NitricX, and discover the vision behind the functional sports beverage brand.",
      "inLanguage": "en-US", "isPartOf": { "@id": "https://www.nitricx.com/#website" },
      "about": { "@id": "https://www.nitricx.com/#organization" }, "mainEntity": { "@id": "https://www.nitricx.com/#founder" },
      "mentions": [{ "@id": "https://www.nitricx.com/#legal-entity" }, { "@id": "https://www.nitricx.com/#brand" }],
      "primaryImageOfPage": { "@id": "https://www.nitricx.com/images/about/giovanni-carlo-palumbo-founder-nitricx.png" },
      "breadcrumb": { "@id": "https://www.nitricx.com/en/about#breadcrumb" } },
    { "@type": "ImageObject", "@id": "https://www.nitricx.com/images/about/giovanni-carlo-palumbo-founder-nitricx.png",
      "contentUrl": "https://www.nitricx.com/images/about/giovanni-carlo-palumbo-founder-nitricx.png",
      "width": 1122, "height": 1402, "caption": "Giovanni Carlo Palumbo — Founder and Principal, NitricX",
      "about": { "@id": "https://www.nitricx.com/#founder" }, "isPartOf": { "@id": "https://www.nitricx.com/en/about#webpage" } }
  ]
}
```

El nodo de la entidad legal está en el grafo de todo el sitio, y no solo en About, porque el footer de **todas** las páginas la nombra. Así el JSON-LD refleja contenido visible en cada página. Sigue habiendo un único script del sitio y uno por página: no se añadieron scripts JSON-LD.

---

## 6. Archivos modificados

| Archivo | Cambio |
|---|---|
| `lib/seo/entities.ts` (nuevo) | Fuente única de `FOUNDER` y `LEGAL_ENTITY`, con listas preparadas para los datos pendientes |
| `lib/seo/jsonld.ts` | `IDS.legalEntity`, nodo de la entidad legal, `Person.worksFor`, `webPageGraph` con `type`, `about`, `mainEntity` y `mentions`, y ImageObject del retrato con `about` |
| `lib/seo/pages.ts` | Title y description de About EN/ES; sin override social para About |
| `lib/trademark.ts` | `footer` sustituye a `footerStatus` y `footerSerial`; nota de re-verificación |
| `components/layout/Footer.tsx` | Aviso simplificado; se quita el enlace y los textos que ya no se usaban |
| `app/[lang]/about/page.tsx` | `AboutPage` con `about`, `mainEntity` y `mentions` |
| `components/pages/about/FounderSection.tsx` | `figure` y `figcaption`; imagen, ALT, nombre, cargo y entidad desde las fuentes únicas |
| `components/pages/about/MissionSection.tsx` | Nombre de la entidad desde `LEGAL_ENTITY` |
| `tests/seo/jsonld.spec.ts` | Dos Organization identificados por `@id`, `AboutPage`, prueba de entidades EN/ES y prueba de que la home se centra en la marca |
| `tests/seo/metadata.spec.ts` | Metadata, OG, X, canonical, hreflang, robots y encabezados de About EN/ES |
| `tests/seo/trademark.spec.ts` | El enlace al expediente se exige en Credentials; nueva prueba del footer simplificado en todas las páginas (también Investors) |
| Revisión final (§13): `FounderSection.tsx`, `MissionSection.tsx` | «organized in / constituida en Wyoming»; se retira «Company No.» |
| Revisión final (§13): `PerformanceHero.tsx`, `IngredientsHero.tsx`, `BlogHero.tsx`, `InvestorsHero.tsx`, `FounderSection.tsx`, `lib/seo/pages.ts`, `lib/trademark.ts` | NITRICX™ en las menciones destacadas y criterio de uso documentado |
| Revisión final (§13): `tests/seo/metadata.spec.ts`, `tests/seo/trademark.spec.ts`, `tests/README.md` | 3 pruebas nuevas y README actualizado |
| `docs/implementation/SEO_002_…_REPORT.md`, `evidence/SEO-002/` | Este informe y las evidencias |

No se modificaron AWS, Docker, nginx, DNS, SSL, Vercel, el PDF, `lib/documents.ts`, `robots.ts` ni `sitemap.ts`.

---

## 7. Resultados de pruebas

El `node_modules` de OneDrive volvió a fallar (`error-boundary.d.ts: File appears to be binary`). Por eso todo se validó en una **copia limpia fuera de OneDrive**, con este procedimiento:

```bash
git ls-files -z -co --exclude-standard | tar --null -T - -cf - | tar -xf - -C <scratchpad>/wc
cd <scratchpad>/wc && npm ci && npm run build && npx tsc --noEmit && npm run lint && npx playwright install chromium && npm run test:seo
```

Se comprobó con `cmp` que los 11 archivos modificados o nuevos son idénticos en la copia y en el repositorio.

| Validación | Resultado |
|---|---|
| `npm run build` (Next 16.2.6, standalone) | OK: todas las rutas SSG generadas |
| `npx tsc --noEmit` | 0 errores (después del build, que genera los tipos `PageProps` y `LayoutProps`) |
| `npm run lint` | 0 errores, 0 warnings |
| `npm run test:seo` (proyectos `seo`, `desktop` y `mobile`) | **131 superadas, 1 omitida, 0 fallidas** (132 en total, 6 nuevas). La omitida es el barrido de viewports de Documents, que por diseño solo corre en desktop |
| Regresión TM-001 | OK: no hay ®, «registered» ni 99382778 en ninguna URL del sitemap; Credentials muestra estado, serial y enlace en EN/ES; el footer simplificado aparece en las 14 URLs y en Investors |
| Regresión DOC-001 | OK: SHA-256 del PDF, `X-Robots-Tag`, `noindex, follow`, navegación y estado sin solicitudes al PDF |
| Canonical y hreflang | OK en las 14 URLs indexables, más una prueba específica de About |
| Validación del vocabulario Schema.org | **328 propiedades comprobadas, 0 errores**. Se contrastaron tipos y `domainIncludes`, incluida la herencia, con `schemaorg-current-https.jsonld` oficial, para About y Home EN/ES |
| Referencias `@id` | Todas se resuelven dentro de cada página (prueba existente) |
| `git diff --check` | OK |
| `NoFallbackError` en el log de `next start` | Aviso conocido y documentado en el informe SEO §17.10. La respuesta HTTP es un 404 correcto |

**No ejecutado:** la ejecución equivalente a producción en Docker (`BASE_URL=http://127.0.0.1:3101`). Se recomienda hacerla con la imagen candidata antes del despliegue (`DEPLOY_RUNBOOK.md`). Tampoco se ejecutó el Rich Results Test de Google, que necesita la URL pública; está en el checklist de §10.

---

## 8. Evidencia visual

En `docs/implementation/evidence/SEO-002/`. Capturas con Playwright Chromium: desktop a 1440×900 y mobile en Pixel 7. Durante las capturas de sección se ocultó el navbar fijo, porque se superponía al recorte.

| Archivo | Contenido |
|---|---|
| `about-en-hero-{desktop,mobile}.png`, `about-es-hero-{desktop,mobile}.png` | Hero de About sin cambios |
| `about-en-founder-{desktop,mobile}.png`, `about-es-founder-{desktop,mobile}.png` | Sección del fundador con `figure`/`figcaption`, visualmente idéntica |
| `footer-en-{desktop,mobile}.png`, `footer-es-{desktop,mobile}.png` | Footer simplificado |
| `credentials-en-{desktop,mobile}.png`, `credentials-es-desktop.png` | Credentials con estado pendiente, serial y enlace |
| `generated-metadata-jsonld.json` | Title, meta, canonical, hreflang y JSON-LD completos de `/en/about`, `/es/about`, `/en` y `/es` |

---

## 9. Información que debe confirmar Giovanni

| # | Dato | Uso | Dónde se incorpora |
|---|---|---|---|
| 1 | Nombre alternativo «Giovanni Carlo Palumbo Vargas»: ¿es su nombre legal completo y autoriza publicarlo? | `Person.alternateName` | `FOUNDER.alternateNames` |
| 2 | URL oficial de su LinkedIn personal | `Person.sameAs` | `FOUNDER.sameAs` y la regla `sameAs` de `tests/seo/jsonld.spec.ts` |
| 3 | URLs oficiales de perfiles de NitricX y de la LLC | `sameAs` | `LEGAL_ENTITY.sameAs` (LLC). Para la marca hace falta una decisión aparte, porque `CLAUDE.md` exige aprobación |
| 4 | Número oficial de registro de la LLC en Wyoming (formato del Secretary of State `AAAA-000000000`) | Texto de About y, si se aprueba, `identifier` | **Resuelto en parte (§13.1):** «Company No. 307-667-1455» se retiró en EN/ES porque su formato coincide con un teléfono. Se volverá a publicar solo el número oficial confirmado |
| 5 | «based in Wyoming» / «con sede en Wyoming» | Texto | **Resuelto (§13.1):** ahora dice «organized in Wyoming, United States» / «constituida en Wyoming, Estados Unidos» |
| 8 | Relaciones corporativas adicionales (otras entidades, participaciones) | JSON-LD y texto | Pendiente. No se declara ninguna relación que no esté documentada |
| 6 | Nombre exacto de la LLC en sus artículos de constitución | Texto y `legalName` | TSDR: «Palumbo Arosemena Holdings» con tipo LLC; el sitio usa «… Holdings LLC». Son coherentes, pero conviene confirmarlo con el certificado de Wyoming |
| 7 | ¿Se autoriza vincular la LLC con NitricX mediante `parentOrganization`? | Opcional | Requiere aprobación según `CLAUDE.md` y documentación de la estructura de propiedad |

---

## 10. Checklist para Google Search Console (configuración manual del CTO)

**Pendiente de acceso:** no hay acceso a Search Console ni capturas. Las tareas siguientes son manuales y **no se ha solicitado nada automáticamente**.

Estado auditado en producción el 2026-12-16:

| Elemento | Estado |
|---|---|
| `robots.txt` | 200, `Allow: /`, sin `Disallow`, declara los 2 sitemaps |
| `sitemap.xml` / `image-sitemap.xml` | 200, 14 URLs canónicas sin Investors ni Documents |
| apex y http | `http://nitricx.com/` y `https://nitricx.com/*` → **301** → `https://www.nitricx.com/*`; `http://www` → 301 → https |
| `/` y rutas sin idioma | 307 a `/en` o `/es` según el idioma (correcto: depende del visitante y no se indexa) |
| URLs heredadas de Wix | 410 con `X-Robots-Tag: noindex` (por ejemplo `/services`) |
| Investors | 200 con `noindex` y fuera del sitemap |
| Documents | 200 con `noindex, follow` y fuera del sitemap; el PDF con `X-Robots-Tag: noindex` |

**URLs canónicas para solicitar indexación después del desplegar** (por orden de prioridad):

1. `https://www.nitricx.com/en/about`
2. `https://www.nitricx.com/es/about`
3. `https://www.nitricx.com/en`
4. `https://www.nitricx.com/es`
5. Resto del sitemap, sin urgencia (Google las rastrea solo): `/en/performance`, `/es/performance`, `/en/ingredients`, `/es/ingredients`, `/en/blog`, `/es/blog`, `/en/blog/why-s7-works`, `/es/blog/why-s7-works`, `/en/blog/functional-beverage-market`, `/es/blog/functional-beverage-market`

**Checklist:**

- [ ] Verificar la propiedad de **dominio** `nitricx.com` (DNS TXT), que cubre www, apex, http y https. Si ya existe una propiedad de prefijo de URL `https://www.nitricx.com/`, mantenerla. *Cualquier cambio de DNS necesita autorización.*
- [ ] Sitemaps: volver a enviar `https://www.nitricx.com/sitemap.xml` y `https://www.nitricx.com/image-sitemap.xml` y comprobar que el estado es «Success» y que aparecen 14 URLs descubiertas.
- [ ] Inspección de URL de `/en/about` y `/es/about`: «URL is on Google» o «can be indexed», con canonical declarada igual a la canonical que elige Google. Hacer una prueba en vivo y revisar el HTML renderizado (el footer simplificado y el JSON-LD).
- [ ] Solicitar indexación **solo** para las URLs 1–4 de la lista anterior, una vez cada una.
- [ ] Rich Results Test y Schema Markup Validator en `/en/about` y `/en`: sin errores. Organization (logo) y Breadcrumb deben aparecer como elegibles. Person, AboutPage y Brand no generan resultados enriquecidos, pero ayudan a entender las entidades.
- [ ] Informe «Páginas» → «Excluidas por la etiqueta noindex»: deben figurar Investors y Documents. Es lo esperado y no hay que corregirlo.
- [ ] Informe «Páginas» → «No encontrada (404)» / «Otro 4xx»: URLs de Wix con 410. Es lo esperado y desaparecerán solas.
- [ ] Resultados del sitio anterior de Wix (Palumbo Corporate Strategies): buscar `site:nitricx.com` y anotar cada URL heredada que siga apareciendo. Confirmar en la inspección que responde 410. Usar la herramienta de retirada **solo** para esas URLs propias con 410, una por una. **No usarla** para páginas legítimas ni para páginas de terceros, y no crear redirecciones masivas.
- [ ] Mejoras → Imágenes: comprobar que el retrato del fundador y las latas aparecen como imágenes indexables.
- [ ] Revisar en 2–4 semanas: impresiones de «NitricX» y «Giovanni Carlo Palumbo». **No se garantiza ninguna posición.**

---

## 11. Riesgos y pendientes

| # | Riesgo o pendiente | Impacto | Acción |
|---|---|---|---|
| 1 | El footer ya no enlaza el expediente en las páginas que no son la home | Bajo | Es el texto aprobado. El estado y el enlace siguen en Credentials, Ingredients («Brand Protection») e Investors |
| 2 | Dos nodos Organization en cada página | Bajo | `WebSite.publisher` y la home apuntan a `#organization` (NitricX), y la LLC tiene un `@id` y un `legalName` distintos. Es un patrón válido; vigilar en Search Console que el logo siga asignado a NitricX |
| 3 | «Company No. 307-667-1455» parece un teléfono | — | **Resuelto:** retirado (§13.1). Falta el número oficial (§9 #4) |
| 4 | «based in Wyoming» frente al domicilio de Florida | — | **Resuelto:** «organized in / constituida en Wyoming» (§13.1) |
| 5 | La solicitud es 1(b) *intent to use* | Informativo | El sitio dice «application filed / pending», que es exacto. El sitio no afirma que haya uso declarado ante la USPTO |
| 6 | El TSDR público lista un correo de correspondencia con el dominio de Palumbo Corporate Strategies | Informativo | Es un registro público ajeno al sitio. No se enlazó ni se citó |
| 7 | FormulaSection dice «NITRICX™ **and the X mark** are trademarks of …» | Bajo (legal) | No hay ninguna solicitud para la «X». Un ™ de derecho común es admisible, pero conviene confirmarlo con asesoría. No se modificó |
| 8 | FormulaSection e Ingredients tienen el nombre de la LLC escrito a mano | Bajo (mantenimiento) | Se pueden migrar a `TRADEMARK.owner` en un ticket menor |
| 9 | `tests/README.md` desactualizado (PDF fuera de git, conteos) | — | **Resuelto (§13.4)** |
| 10 | Validación en Docker y Rich Results Test | Medio antes del despliegue | Docker local: **hecho (§13.5)**. Pendiente en AWS con la imagen candidata del servidor (`DEPLOY_RUNBOOK.md`) y Rich Results Test tras el despliegue (§10) |
| 12 | Logo, favicons, OG image y latas mostraban **®** (§13.3) | — | **Resuelto (§14).** Queda pendiente el arte de producción de las latas físicas, fuera del sitio (§14.5) |
| 11 | `node_modules` en OneDrive corrupto | Entorno local | Reinstalar fuera de OneDrive o seguir validando en una copia limpia |

---

## 12. Recomendación

**GO para el PR** (actualizado el 2026-12-17, después de la revisión final de §13):

- build, tsc y lint están limpios;
- Playwright local: **134 superadas, 1 omitida por diseño, 0 fallidas** (135 pruebas); contenedor Docker candidato: 133 superadas, 2 omitidas por diseño, 0 fallidas;
- el vocabulario Schema.org valida sin errores (328 propiedades);
- no hay cambios de infraestructura ni de diseño, salvo el texto de marca de §13;
- no se publican datos sin confirmar.

**Antes de desplegar** (no bloquea el PR):

1. Repetir la suite contra la imagen candidata construida en el servidor (`DEPLOY_RUNBOOK.md`).
2. Inventario gráfico: corregido (§14). Después del despliegue, comprobar la vista previa de los enlaces compartidos (la caché de Open Graph de redes sociales puede tardar en renovar la OG image) y el favicon en los resultados de Google.

Merge y despliegue quedan pendientes de autorización expresa.

---

## 13. Revisión final (2026-12-17)

### 13.1 Correcciones de About Us

| | Antes | Ahora |
|---|---|---|
| EN, biografía del fundador | «…corporate strategy entity **based in** Wyoming, United States.» | «…corporate strategy entity **organized in Wyoming, United States**.» |
| ES, biografía del fundador | «…estrategia corporativa **con sede en** Wyoming, Estados Unidos.» | «…estrategia corporativa **constituida en Wyoming, Estados Unidos**.» |
| EN, «Operated under» | «Wyoming, United States · Company No. 307-667-1455» | «Organized in Wyoming, United States» |
| ES, «Operado por» | «Wyoming, Estados Unidos · Compañía No. 307-667-1455» | «Constituida en Wyoming, Estados Unidos» |

- El número se retiró temporalmente hasta que se confirme el número oficial de registro de la LLC (§9 #4).
- No se publica ninguna dirección física. El JSON-LD ya usaba «organized in Wyoming» y no cambia.
- Nueva prueba: `About describes the legal entity accurately (en|es)` en `tests/seo/metadata.spec.ts`.

### 13.2 Revisión del uso de NITRICX™ en el texto

Criterio aplicado (documentado en `lib/trademark.ts`): **NITRICX™** (`TRADEMARK_DISPLAY`) en las menciones comerciales destacadas; el nombre sin símbolo en el texto corrido, las URLs, los ALT, los identificadores y los datos estructurados.

| Ubicación | EN | ES | Estado |
|---|---|---|---|
| Title y título social de la home | «NITRICX™ — Premium Natural Performance Drink» | «NITRICX™ — Bebida Premium de Rendimiento Natural» | **Cambiado**: antes «NitricX™», la única forma mixta con símbolo del sitio |
| Performance, introducción del hero | «NITRICX™ works at the cellular level…» | «NITRICX™ actúa a nivel celular…» | **Cambiado** (antes «NitricX») |
| Ingredients, introducción del hero | «NITRICX™ contains 13…» | «NITRICX™ contiene 13…» | **Cambiado** |
| About, visión del fundador (primera mención de la marca en el texto) | «NITRICX™ is not just a product…» | «NITRICX™ no es solo un producto…» | **Cambiado** |
| Blog, introducción | «…research behind NITRICX™.» | «…investigación detrás de NITRICX™.» | **Cambiado** |
| Investors, introducción del hero | «NITRICX™ enters a $24 billion…» | «NITRICX™ entra a un mercado…» | **Cambiado** |
| Footer (todas las páginas) | «NITRICX™ is a trademark of Palumbo Arosemena Holdings LLC.» | «NITRICX™ es una marca comercial de…» | Sin cambios (texto aprobado) |
| Credentials (home) | Tarjeta NITRICX™, estado pendiente, serial 50255598 y enlace USPTO | Igual | Sin cambios (instrucción expresa) |
| Textos legales (Credentials, Ingredients, FormulaSection) | NITRICX™ | NITRICX™ | Sin cambios |
| Ingredients «Brand Protection»; Investors (hero, tabla, roadmap, description) | Mencionan la solicitud pendiente | Igual | **Sin cambios**: describen expresamente el estado de la marca, así que se mantiene la precisión jurídica. Investors tiene `noindex` y es material para inversionistas |
| Titulares grandes («Why NitricX Exists.», «The NitricX Blog», «NitricX vs. the…», «The NitricX»), texto corrido, entradas del blog, ALT de las latas, «© NitricX» | NitricX | NitricX | Sin cambios: añadir el símbolo en todas partes sería indiscriminado, y en los titulares cambiaría el diseño |
| JSON-LD (`name`, `alternateName`), URLs, `@id`, sitemap | NitricX | NitricX | Sin cambios |
| S7®, Bluava® y marcas de terceros | — | — | Sin cambios |

No hay ningún ® ni «registered» para NITRICX, ni referencias al trademark anterior o a CBD. La nueva prueba `prominent brand mentions use NITRICX™…` (`tests/seo/trademark.spec.ts`) comprueba las menciones de la tabla y que «NitricX™» no vuelva a aparecer en ninguna URL del sitemap.

### 13.3 Inventario gráfico de la marca (para aprobación del CTO)

Revisión visual de cada recurso. En esta revisión no se modificó ningún archivo gráfico. **Actualización:** el CTO aprobó las correcciones y quedaron aplicadas en §14, que tiene el inventario final.

| Recurso | Dónde se usa | Marca visible | Símbolo | Recomendación |
|---|---|---|---|---|
| Logo del navbar | Todas las páginas | «NITRICX» como **texto HTML** | Ninguno | Opcional: añadir un ™ en superíndice. Es un cambio de diseño (y `tests/e2e/identity.spec.ts` espera el texto «NITRICX»), así que requiere aprobación |
| Logo del footer | Todas las páginas | «NITRICX» como texto HTML | Ninguno | Igual que el navbar. El aviso del footer ya muestra NITRICX™ |
| `public/images/brand/nitricx-logo.png` | JSON-LD `#logo` (Organization/Brand), resultados de Google | Logo circular «NitricX» | **®** | **Prioridad alta**: sustituir el ® por ™ en el archivo fuente y exportarlo de nuevo con el mismo nombre y tamaño |
| `app/icon1.png`, `app/icon2.png`, `app/apple-icon.png` (favicons) | Pestaña del navegador, iOS y resultados de Google | Logo circular | **®** | **Prioridad alta**, igual que el logo. Google muestra el favicon en los resultados |
| `public/og-image.jpg` (1200×630) | Open Graph y X de todas las páginas | 4 latas «NitricX» | **®** en cada lata | **Prioridad alta**: es la imagen de cada enlace compartido. Regenerarla con latas con ™ o sin símbolo |
| `public/images/products/nitricx-{coconut,blue-raspberry,black-cherry,grape}-12-oz-can.png` | Product JSON-LD e image sitemap | Lata «NitricX» | **®** | Retocar el ® de las latas (™ o sin símbolo). Si la lata física ya se imprimió con ®, debe corregirse también el arte de producción |
| `public/images/products/nitricx-*-12-oz-can-flavor-label.png` (4) | Home (FlavorScroll) | Lata + insignia circular | **®** en la lata y en la insignia | Igual que las latas |
| `public/images/products/nitricx-performance-drink-12-oz-can.png` | Home y Product JSON-LD | Póster «PERFORMANCE» con lata y texto «NitricX is built for athletes…» | **®** en la lata; texto sin símbolo | Retocar la lata. El texto del póster puede quedar igual |
| `public/video-poster.webp` y `public/video.mp4` | Hero de la home | Lata blanca en las primeras escenas | No legible en la resolución publicada | Revisar el arte fuente del video. Si la lata lleva ®, regenerar la escena |
| `public/images/ingredients/…`, `…/performance/…cyclist…`, `public/images/flow/*`, imágenes del blog | Ingredients, Performance, home, blog | Ninguna (el S7® de la imagen del blog es marca de tercero) | — | Sin acción |
| `public/images/documents/nitricx-ppm-cover.webp` | Documents | «NITRIC X», sin símbolo | Ninguno | Sin acción (DOC-001; no se modifica el PPM) |
| `public/images/tree_cans.png`, `public/video_old.mp4` | **No se usan en el código**, pero están versionados y se sirven públicamente | Latas «NitricX» | **®** (`video_old.mp4` incluye además una lata con etiqueta trasera) | Retirarlos de `public/` en un ticket de limpieza, con aprobación |
| `public/final.mp4`, `public/images/ceo1.png`, `vt*.webp`, capturas `Screenshot 2026-04-22…`, `IMG_*`, `PHOTO-*` | No se usan en el código (herencia) | `final.mp4`: ciclista, sin marca | — | Incluirlos en la misma limpieza: no aportan nada y se sirven en URLs públicas |

Resumen: **todo el arte del logo y de las latas lleva ®**. El texto del sitio ya no lo afirma (las pruebas lo bloquean), pero el logo, los favicons, la OG image y las latas sí lo muestran. Es la recomendación más importante antes de una campaña o de solicitar la indexación (§10).

### 13.4 Documentación y limpieza

- `tests/README.md`: conteo actual (135 pruebas), PDF y portada versionados desde DOC-001 (#5), nota de OneDrive sobre `node_modules`, `tsc` después del build y una sección sobre las pruebas de SEO-002.
- Evidencias de `evidence/SEO-002/` regeneradas con el código final (§13.6).
- `docs/implementation/evidence/SEO-002.zip` **no se versiona**: solo duplicaba las 16 capturas anteriores de la carpeta. Se dejó en el disco, sin seguimiento.
- No se modificaron el PPM, Documents Center, `lib/documents.ts`, AWS, nginx, Docker, DNS ni SSL.

### 13.5 Resultados de la revisión final

Validación en una copia limpia fuera de OneDrive (§7). Se comprobó con `cmp` que todos los archivos de código y pruebas son idénticos en la copia y en el repositorio.

| Validación | Resultado |
|---|---|
| `npm run build` | OK |
| `npx tsc --noEmit` | 0 errores |
| `npm run lint` | 0 errores, 0 warnings |
| Playwright (servidor `next start` limpio) | 133 superadas, 2 omitidas, 0 fallidas. La segunda omisión es la comprobación del sistema de archivos de `public/`, que solo corre sin `BASE_URL`; ejecutada aparte: superada. Resultado local equivalente: **134 superadas, 1 omitida, 0 fallidas** |
| Regresiones TM-001 y DOC-001 | OK (incluidas en la suite) |
| Schema.org | 328 propiedades, 0 errores (About y Home EN/ES) |
| Docker candidato local (`app-nitricx:candidate-seo002-local`, `127.0.0.1:3101`) | **133 superadas, 2 omitidas, 0 fallidas**. Después se detuvo el contenedor y se eliminó la imagen local |
| `git diff --check` | OK |

Nota: en el puerto 3100 seguía activo un `next start` de la sesión anterior con el build viejo, y Playwright lo reutilizaba (`reuseExistingServer`). La suite se ejecutó contra un servidor nuevo en el puerto 3102. El proceso viejo no se detuvo porque no lo inició esta sesión.

### 13.6 Evidencias

Además de las capturas de §8 (regeneradas):

| Archivo | Contenido |
|---|---|
| `about-{en,es}-mission-{desktop,mobile}.png` | Bloque «Operated under / Operado por» sin el número y con «Organized in / Constituida en Wyoming» |
| `about-{en,es}-founder-{desktop,mobile}.png` | Biografía con «organized in / constituida en» y la visión con NITRICX™ |
| `tm-{performance,ingredients}-{en,es}-{desktop,mobile}.png`, `tm-{blog,investors}-{en,es}-desktop.png` | Introducciones con NITRICX™ |
| `generated-metadata-jsonld.json` | Metadata y JSON-LD finales (title de la home con NITRICX™) |

---

## 14. Consistencia gráfica del trademark (2026-12-17, aprobada por el CTO)

Autorización: ™ discreto en el logo HTML; ® → ™ en el logo PNG, la OG image, las latas, las etiquetas de sabor y el póster; eliminar ® de los favicons. Sin cambios en el video, el PPM, las marcas de terceros ni los archivos antiguos.

### 14.1 Archivos fuente

No hay archivos de diseño editables (PSD, AI, SVG, Figma) en el proyecto ni en `D:\OneDrive\Documents\PROJECTS\NITRICX\source`. Esa carpeta solo tiene PNG aplanados de 1122×1402 (`black`, `blueberry`, `coconut`, `grape`, que también llevan ®), `plants.png`, `Ideas.png`, el PDF del PPM y videos. Por eso se editaron los recursos publicados a nivel de píxel. **No se regeneró ninguna imagen con IA.** La carpeta `source` no se modificó.

### 14.2 Método

Herramienta local con `sharp`, que ya forma parte de las dependencias. No se añadió nada al repositorio. Para cada marca:

1. **Detección:** se buscan los píxeles que contrastan con el fondo dentro de una caja ajustada al ®. De ahí salen el centro, el diámetro y el color exacto del ® original.
2. **Borrado:** solo se rellena el disco del ® más un margen de 1,5 a 6 px para cubrir el antialiasing y la sombra. En las latas, con gotas y textura metálica, se usa **clonado sin costuras** (Poisson): la textura sale de una zona limpia de la misma columna de la lata y los colores se ajustan al borde. En los fondos lisos (logo, insignias y favicons) se usa un relleno armónico del degradado. Si el disco tocaba otro elemento, como la X blanca, se limitó para no tomar su color.
3. **™:** se dibuja en el color medido del ®, alineado arriba a la izquierda con él y con un ancho del 90 % de su diámetro. En las latas y el póster se usa Segoe UI Semilight, porque su trazo coincide con el anillo fino del ®. En las marcas de 11 a 16 px (logo PNG, insignias y OG image) se usa Arial, para que siga siendo legible.

Verificación automática con los originales de `HEAD`:

| Recurso | Dimensiones y canales | Alfa | Píxeles cambiados (Δ>2) | Zona cambiada |
|---|---|---|---|---|
| 4 latas `nitricx-*-12-oz-can.png` (1024×1536, RGBA) | Iguales | Idéntico | 715–1036 por lata | Solo el disco del ® (unos 35×35 px) |
| 4 etiquetas `*-flavor-label.png` (RGBA) | Iguales | Idéntico | 981–1053 por imagen | Solo los dos ® (lata e insignia) |
| `nitricx-performance-drink-12-oz-can.png` (1122×1402, RGB) | Iguales | — | 405 | `[862,353]–[884,376]` |
| `nitricx-logo.png` (239×239) | Iguales | Idéntico | 312 | `[205,72]–[225,90]` |
| `app/icon2.png` 512, `icon1.png` 192, `apple-icon.png` 180 | Iguales | Idéntico | 1396 / 203 / 156 | Solo el área del ® |
| `app/favicon.ico` (16, 32 y 48 px) | Iguales | — | — | Los 3 fotogramas se regeneraron desde el `icon2.png` corregido con Lanczos, el mismo método con el que se hicieron los originales (diferencia media frente al original menor de 2,5/255). Así se evitó retocar a mano un ® de 3 px sobre el borde semitransparente |
| `public/og-image.jpg` (1200×630) | Iguales | — | Recodificación JPEG | Calidad 97 con croma 4:4:4: **50,3 dB** de PSNR solo por la recodificación, sin pérdida visible. Pasa de 120 KB a 242 KB |

Los PNG se guardaron sin pérdida y pesan entre un 4 % y un 36 % menos por la compresión. La calidad no cambia.

### 14.3 Logo HTML (navbar y footer)

`NITRIC<span>X</span>` + `<span>™</span>` (`TRADEMARK.symbol`): el símbolo mide un 45 % del tamaño del logotipo, tiene peso medio, se alinea con la altura de las mayúsculas y hereda el color y el hover. Un margen derecho negativo anula su ancho, así que **la maquetación de la cabecera y del footer no se mueve** (el menú de escritorio quedaba desplazado unos 4 px en la primera versión; está corregido y se puede comparar en las capturas). Se actualizó `tests/e2e/identity.spec.ts`, que ahora espera «NITRICX™».

### 14.4 Video del hero y póster (solo revisión)

Se revisaron el póster `video-poster.webp` (1280×720) y fotogramas de `video.mp4` (1280×720, 10 s) ampliados sobre la lata. La lata es una representación generada en la que **no se puede leer ningún símbolo**: ni ® ni ™, y ni siquiera el texto completo de la marca. **No requiere cambios.** Se observa además una pequeña marca de agua de herramienta de generación (✦) en la esquina inferior derecha del video. No es un tema de trademark; se deja anotado para el CTO.

### 14.5 Inventario final

| Recurso | Antes | Ahora |
|---|---|---|
| Logo HTML del navbar y del footer | NITRICX (sin símbolo) | **NITRICX™** (™ pequeño) |
| `public/images/brand/nitricx-logo.png` (JSON-LD `#logo`) | ® | **™** |
| `app/icon1.png`, `app/icon2.png`, `app/apple-icon.png`, `app/favicon.ico` | ® | **Sin símbolo** (identidad intacta) |
| `public/og-image.jpg` | ® ×4 | **™ ×4** |
| `nitricx-{coconut,blue-raspberry,black-cherry,grape}-12-oz-can.png` | ® | **™** |
| `nitricx-*-12-oz-can-flavor-label.png` (4) | ® en la lata y en la insignia | **™ en ambos** |
| `nitricx-performance-drink-12-oz-can.png` | ® en la lata | **™** (S7® y Bluava® del póster, sin cambios) |
| `video.mp4` / `video-poster.webp` | Sin símbolo legible | Sin cambios |
| `nitricx-ppm-cover.webp`, PDF del PPM | Sin símbolo | Sin cambios (fuera de alcance) |

**Pendientes de intervención manual** (no se tocaron, por instrucción o por falta de fuente):

1. **Arte de producción de las latas físicas.** Las representaciones del sitio ya muestran ™, pero si el arte de impresión de la lata lleva ®, debe corregirse en el archivo original de diseño, que no está en el proyecto.
2. **Archivos fuente** `source/{black,blueberry,coconut,grape}.png`: siguen con ®. No los usa el sitio. Deben corregirse si se vuelven a utilizar.
3. **Archivos antiguos no usados** que se sirven públicamente con ®: `public/images/tree_cans.png` y `public/video_old.mp4`. Su retirada queda para el ticket de limpieza (§13.3).
4. **Videos** (`video.mp4`, `final.mp4`): sin cambios. Se recomienda revisar el arte fuente si se producen nuevas versiones.
5. Si se quiere un arte maestro con ™ para futuras exportaciones (redes sociales o impresos), lo ideal es pedir el archivo vectorial del logo al diseñador. Los PNG corregidos sirven para la web.

### 14.6 Validación

En una copia limpia fuera de OneDrive. Se comprobó con `cmp` que el código es idéntico al del repositorio.

| Validación | Resultado |
|---|---|
| `npm run build` / `npx tsc --noEmit` / `npm run lint` | OK / 0 errores / 0 errores, 0 warnings |
| Playwright (servidor limpio en el puerto 3102) | 133 superadas, 2 omitidas, 0 fallidas; la comprobación del sistema de archivos de `public/` también se superó → equivalente local: **134 superadas, 1 omitida, 0 fallidas** |
| Docker candidato local (`127.0.0.1:3101`, imagen eliminada después) | **133 superadas, 2 omitidas, 0 fallidas**. El contenedor sirve la OG image corregida |
| Regresiones TM-001 y DOC-001 | OK: no hay ® en el HTML, Credentials no cambia y el PPM y su SHA-256 tampoco |
| `git diff --check` | OK |

### 14.7 Evidencias (`evidence/SEO-002/branding/`)

Las capturas «antes» se tomaron del build anterior y las «después», del build corregido. En las capturas de página, la parte roja es el antes y la verde, el después.

| Archivo | Contenido |
|---|---|
| `brand-navbar-{en,es}-{desktop,mobile}.png` | Logo del navbar (la maquetación no cambia) |
| `brand-footer-logo-{en,es}-{desktop,mobile}.png` | Logo del footer |
| `brand-flavor-label-coconut-{en-desktop,en-mobile,es-desktop}.png` | Carrusel de sabores de la home: lata e insignia |
| `brand-can-black-cherry-{en,es}-{desktop,mobile}.png` | Latas de la colección (Ingredients) |
| `brand-performance-poster-{en-desktop,en-mobile,es-desktop}.png` | Póster de Performance |
| `asset-*-zoom.png`, `asset-*-full.png`, `asset-favicon-ico-48.png` | Comparación ampliada de cada recurso, a la izquierda el original y a la derecha el corregido: latas, etiquetas, póster, OG, logo, iconos y favicon |
