# TM-002 / ASSET-001: consistencia del mensaje de trademark y de los recursos gráficos

- **Fecha:** 2026-12-18
- **Rama:** `fix/trademark-messaging-and-assets`, creada desde `main` = `origin/main` = `bf1be52` (fast-forward)
- **Estado:** implementado, validado y **aprobado por el CTO** (2026-12-18), con los ajustes de §12. El CTO autorizó el commit, el push y el PR hacia `main`. **Sin merge ni despliegue.**
- **Referencias:** `SEO_002_FOUNDER_CORPORATE_ENTITY_REPORT.md` §§13–14, `TM_001_TRADEMARK_STATUS_REPORT.md`, `lib/trademark.ts`

## 1. Objetivo

El fundador pidió que NITRICX use el símbolo ™ **sin destacar constantemente que la solicitud está pendiente**. SEO-002 simplificó el footer, pero «Pending» y «en trámite» seguían en Credentials, en el texto legal de la home, en Ingredients y en Investors.

El cambio afecta **solo a la presentación pública**. El estado jurídico real no cambia: sigue siendo una solicitud. No se presenta en ningún sitio como registro concedido.

## 2. Preflight

| Comprobación | Resultado |
|---|---|
| Rama inicial | `feat/founder-corporate-seo`, ya incorporada en `main` mediante el PR #6 |
| Commits locales sin publicar | Ninguno |
| `origin/main` | `bf1be52`, el commit desplegado que se indicó |
| Working tree | Limpio, salvo `docs/implementation/evidence/SEO-002.zip`, sin seguimiento. SEO-002 §13.4 ya lo había documentado como no versionado. **Se dejó intacto.** |
| Acción | `main` actualizado por fast-forward a `bf1be52` y rama nueva creada. No se descartó nada. |

## 3. TM-002: cambios de texto (implementado)

### 3.1 Fuente de verdad (`lib/trademark.ts`)

Se mantienen sin cambios: `mark: "NITRICX"`, `symbol: "™"`, **`status: "pending"`**, `serialNumber: "50255598"`, `owner: "Palumbo Arosemena Holdings LLC"` y `recordUrl` (expediente TSDR). Se añadió un comentario con la regla de presentación de TM-002. Solo cambian los textos públicos:

| Campo | Idioma | Antes | Ahora |
|---|---|---|---|
| `status` (etiqueta de Credentials) | EN | Trademark Application Pending | **U.S. Trademark Application** |
| | ES | Solicitud de registro de marca en trámite | **Solicitud de registro de marca en EE. UU.** |
| `serial` | EN/ES | U.S. Application Serial No. 50255598 / Solicitud de EE. UU. N.º 50255598 | Sin cambios |
| `viewRecord` y enlace | EN/ES | Enlace al expediente USPTO | Sin cambios |
| `legal` | EN | NITRICX™ is a trademark of Palumbo Arosemena Holdings LLC. ~~U.S. trademark application Serial No. 50255598 is pending before the United States Patent and Trademark Office.~~ | Solo se eliminó la segunda oración |
| | ES | NITRICX™ es una marca comercial de Palumbo Arosemena Holdings LLC. ~~La solicitud de registro de marca en EE. UU. N.º 50255598 se encuentra en trámite ante la Oficina de Patentes y Marcas de los Estados Unidos.~~ | Solo se eliminó la segunda oración |

### 3.2 Por página e idioma

| Página / ubicación | Idioma | Antes | Ahora |
|---|---|---|---|
| Home, Credentials (tarjeta USPTO) | EN | Trademark Application Pending | U.S. Trademark Application (+ serial + enlace, sin cambios) |
| | ES | Solicitud de registro de marca en trámite | Solicitud de registro de marca en EE. UU. (+ serial + enlace) |
| Home, texto legal | EN | …LLC. U.S. trademark application Serial No. 50255598 is pending before the United States Patent and Trademark Office. S7® is a registered trademark of VDF FutureCeuticals, Inc. Production… | NITRICX™ is a trademark of Palumbo Arosemena Holdings LLC. S7® is a registered trademark of VDF FutureCeuticals, Inc. Production and distribution managed in partnership with Power Brands Beverage Specialists (Van Nuys, CA) and formulation services by Pro-Liquitech / Flavorman (Louisville, KY). |
| | ES | …LLC. La solicitud … se encuentra en trámite ante la Oficina de Patentes y Marcas de los Estados Unidos. S7® es una marca registrada… | NITRICX™ es una marca comercial de Palumbo Arosemena Holdings LLC. S7® es una marca registrada de VDF FutureCeuticals, Inc. La producción y distribución… (resto sin cambios) |
| Home, introducción de Credentials | EN/ES | «U.S. trademark application filed.» / «Solicitud de marca presentada en EE. UU.» | Sin cambios (ya era neutral) |
| Ingredients, Brand Protection | EN | A U.S. trademark application for NITRICX™ is pending before the USPTO (Serial No. 50255598). | **U.S. trademark application filed with the USPTO (Serial No. 50255598).** |
| | ES | La solicitud de registro de marca NITRICX™ se encuentra en trámite ante la USPTO (Solicitud N.º 50255598). | **Solicitud de registro de marca presentada ante la USPTO (N.º 50255598).** |
| Investors, introducción del hero | EN | …formula, a brand with a pending U.S. trademark application, and a full retail… | …formula, **a U.S. trademark application filed with the USPTO**, and a full retail… |
| | ES | …diferenciada, una marca con solicitud de registro en trámite en EE. UU. y una red… | …diferenciada, **una solicitud de registro de marca presentada ante la USPTO** y una red… |
| Investors, indicador del hero (USPTO) | EN | Trademark Application Pending | **U.S. Trademark Application** |
| | ES | Solicitud de Marca en Trámite | **Solicitud de Marca en EE. UU.** |
| Investors, tabla comparativa (IP Protection) | EN | USPTO trademark application No. 50255598 (pending) | **USPTO trademark application No. 50255598** |
| | ES | Solicitud de marca USPTO N.º 50255598 (en trámite) | **Solicitud de marca USPTO N.º 50255598** |
| Investors, roadmap | EN | Fase 1, «2025 — Completed»: «U.S. trademark application filed with the USPTO» | **Hito retirado del roadmap** (decisión del CTO, §12). Fases, fechas y estados sin cambios |
| | ES | Fase 1, «2025 — Completada»: «Solicitud de marca presentada ante la USPTO» | **Hito retirado del roadmap**. Fases, fechas y estados sin cambios |
| Investors, meta description | EN | …market. Pending U.S. trademark application, industry partnerships… | …market. **U.S. trademark application filed**, industry partnerships… |
| | ES | …$24B. Solicitud de marca en trámite en EE. UU., alianzas… | …$24B. **Solicitud de marca presentada en EE. UU.**, alianzas… |
| Investors, JSON-LD | EN/ES | La entidad legal se describe como «Applicant for U.S. trademark application Serial No. 50255598» | Sin cambios: ya era neutral y preciso |

Nota sobre la tabla: en una primera versión se usó «U.S. trademark application filed with the USPTO (Serial No. 50255598)». Las capturas mostraron que la celda pasaba a ocupar dos líneas y que en ES «N.º» quedaba separado del número. Por eso se recuperó la redacción original sin el sufijo de estado: cabe en una línea, como antes, y no altera la maquetación.

### 3.3 Inventario de la auditoría integral

Se buscó en todo el código versionado, excepto `docs/` y `tests/`: páginas EN/ES, componentes compartidos, metadata (`lib/seo/pages.ts`), JSON-LD (`lib/seo/*`), blog, textos legales y traducciones. Variantes buscadas: pending, awaiting examination, en trámite, pendiente(s), registered, registrada, NITRICX®, NitricX®, 99382778, USPTO, serial y solicitud. Después se comprobó con Playwright el HTML renderizado de las 14 URLs del sitemap y de Investors EN/ES (§6).

| Hallazgo | Ubicación | Decisión |
|---|---|---|
| «Pending» / «en trámite» sobre NITRICX | `lib/trademark.ts` (status, legal), Ingredients, Investors (hero, indicador, tabla, metadata) | **Corregido** (§3.2) |
| Solicitud de 2026 atribuida a 2025 | Roadmap de Investors | **Corregido**: hito retirado (§3.2 y §12). La solicitud sigue documentada en el hero, el indicador, la tabla y Credentials |
| «S7® is a registered trademark of VDF FutureCeuticals, Inc.» / «S7® es una marca registrada…» | Credentials, Ingredients y FormulaSection | **Se mantiene**: marca de tercero legítima |
| Bluava®, S7® | Investors, Ingredients, blog | **Se mantiene** |
| «NITRICX™ and related marks are trademarks of…» / «…and the X mark…» | Ingredients y FormulaSection | Se mantiene: usa ™ sin afirmar un registro |
| Footer «NITRICX™ is a trademark of…» | Todas las páginas | Sin cambios (aprobado en SEO-002) |
| NITRICX®, NitricX®, «Registered Trademark», «Marca Registrada», 99382778 | Código y HTML | **0 ocurrencias** |
| «Pending» en `lib/documents.ts` y `lib/seo/entities.ts` | Comentarios y tipos internos («pending-approval», «Pending confirmation») | No tienen relación con la marca ni se publican. Sin cambios |
| CBD en el texto del sitio | — | 0 ocurrencias. Solo aparecía dentro de una captura de imagen, que se retiró (§4) |

## 4. ASSET-001: recursos públicos obsoletos (implementado)

Se comprobaron las referencias en el código, `next.config.ts` (redirects y headers), los estilos, `app/sitemap.ts`, `app/image-sitemap.xml`, `lib/seo/images.ts` y el HTML generado. Para cada archivo no usado de `public/` se buscó también su nombre en el código, incluidas las rutas dinámicas (`/images/products/nitricx-${flavor}…`). Luego se revisó cada uno visualmente.

### 4.1 Retirados de `public/` (`git rm`; el historial de git los conserva)

| Archivo | Último commit | Motivo |
|---|---|---|
| `public/images/tree_cans.png` (1802×873) | `d4c85fb` | No se usa. Muestra 3 latas «NitricX®» |
| `public/video_old.mp4` (23,6 MB) | `0533c22` | No se usa. Latas con ® (revisado en SEO-002 §13.3) |
| `public/images/IMG_0541-1_JPG.jpg` | `d4c85fb` | No se usa. Lata dorada «NitricX® Pump» con **®** visible (verificado ampliando la imagen) |
| `public/images/IMG_4552-2_JPG.jpg` | `d4c85fb` | No se usa. Lata azul «NitricX®» con **®** visible |
| `public/images/Screenshot 2026-04-22 at 3_30_01 PM.png` (con U+202F antes de «PM») | `d4c85fb` | No se usa. Es una captura del expediente **anterior 99382778** («NITRIC X», «PENDING») cuyos productos mencionan **CBD**. Contradice TM-001 y la regla de no publicar CBD |

Los tres últimos amplían la lista del ticket. Se retiraron porque presentan **la misma inconsistencia** (® o la solicitud anterior y CBD), no se usan y sus URLs eran públicas. **El CTO aprobó retirar los cinco y no restaurar los tres adicionales.**

**Verificado** en el build local: las 5 URLs responden **404**, sin contenido de imagen ni de video. Ninguna página, ni el sitemap, ni el image sitemap, ni robots.txt las mencionan. No se añadieron redirects: no existe un recurso equivalente.

### 4.2 Recursos no usados que se conservan (sin la inconsistencia de marca)

| Archivo | Contenido | Recomendación |
|---|---|---|
| `public/images/ceo1.png` | Foto antigua del fundador | Limpieza opcional (§9 #5) |
| `Screenshot 2026-04-22 …` (otros 5) | Textos y logo de S7®, premios NIE / Food Matters | Marcas de terceros. Limpieza opcional |
| `PHOTO-2026-04-10-09-57-35.jpg` | Lata blanca «NitricX» **sin ®** (solo el S7® de terceros) | Limpieza opcional |
| `vt*.webp` (12), `transparent.png`, `google_maps_pin_icon.png` | Teselas de mapa, píxel transparente, icono | Limpieza opcional |
| `public/final.mp4` | Ciclista sin marca (SEO-002) | Limpieza opcional |

Ninguno muestra NITRICX con ® ni la solicitud anterior. No se tocaron, para evitar una limpieza masiva sin justificación.

## 5. Archivos fuente y recursos aprobados

### 5.1 `D:\OneDrive\Documents\PROJECTS\NITRICX\source` (verificado, sin modificar)

`black.png`, `blueberry.png`, `coconut.png`, `grape.png`: 1122×1402, RGB y fondo blanco, con **®** en la lata y en la insignia. **Se conservan como históricos.** No se sobrescribieron ni se copiaron. No hay archivos editables (PSD, AI, SVG, Figma).

**¿Existen versiones equivalentes con ™?** En parte. Se comparó cada fuente con su etiqueta de sabor corregida del sitio buscando el desplazamiento de menor error en los píxeles opacos:

| Fuente | Equivalente corregido en el sitio | Tamaño | Desplazamiento | RMSE (0–255) |
|---|---|---|---|---|
| `black.png` | `nitricx-black-cherry-12-oz-can-flavor-label.png` | 1010×1375 RGBA | (45, 27) | 4,71 |
| `blueberry.png` | `nitricx-blue-raspberry-12-oz-can-flavor-label.png` | 967×1359 RGBA | (83, 28) | 0,01 |
| `coconut.png` | `nitricx-coconut-12-oz-can-flavor-label.png` | 1067×1376 RGBA | (15, 26) | 1,18 |
| `grape.png` | `nitricx-grape-12-oz-can-flavor-label.png` | 1035×1371 RGBA | (35, 27) | 3,04 |

Conclusión: las etiquetas corregidas son **recortes 1:1** de las fuentes, a la misma escala y con la misma composición, con el fondo eliminado (alfa) y el ® cambiado por ™ (SEO-002 §14). El error residual se debe al retoque del símbolo y al borde del recorte. **No son reemplazos exactos**: les falta el margen y el fondo blanco del lienzo de 1122×1402. Si en el futuro hiciera falta el lienzo completo, se podría reconstruir de forma mecánica pegando la etiqueta corregida sobre blanco en el desplazamiento medido, sin IA. **Decisión del CTO: por ahora no se generan imágenes nuevas ni archivos vectoriales**, y los originales de `source/` se conservan como históricos.

### 5.2 Recursos aprobados para referencias futuras

| Uso | Recurso aprobado (en el repo) | Estado |
|---|---|---|
| Logo (web) | Logo HTML «NITRICX™» (`Navbar.tsx` / `Footer.tsx`) | Aprobado (SEO-002 §14.3) |
| Logo (imagen, JSON-LD) | `public/images/brand/nitricx-logo.png` 239×239, con ™ | Aprobado. Es solo un raster pequeño |
| Latas | `public/images/products/nitricx-{coconut,blue-raspberry,black-cherry,grape}-12-oz-can.png` 1024×1536, con ™ | Aprobado |
| Etiquetas | `public/images/products/nitricx-*-12-oz-can-flavor-label.png`, con ™ en la lata y la insignia | Aprobado. Equivalente recortado de `source/*.png` (§5.1) |
| Favicons | `app/icon1.png`, `app/icon2.png`, `app/apple-icon.png`, `app/favicon.ico`, sin símbolo | Aprobado |
| Open Graph | `public/og-image.jpg` 1200×630, ™ ×4 | Aprobado |
| Performance poster | `public/images/products/nitricx-performance-drink-12-oz-can.png` 1122×1402, con ™ (S7® y Bluava® intactos) | Aprobado |
| `source/{black,blueberry,coconut,grape}.png` | Con ® | **Histórico; no usar** sin corregir |

**Propuesta (no implementada, aplazada por el CTO):** un logo vectorial (SVG) sería útil para impresos y redes. No existe ningún archivo maestro oficial y no se ha creado ninguno.

## 6. Validación (verificado)

Entorno: copia limpia fuera de OneDrive, creada con `git ls-files -co --exclude-standard`. Se reutilizó el `node_modules` del entorno anterior (mismo `package-lock.json`). Se comprobó con `cmp` que los archivos modificados son idénticos a los de la rama. Se usó un servidor propio en `:3102`, porque `:3100` está ocupado por un proceso ajeno, que no se tocó. El servidor se detuvo al terminar.

| Comprobación | Resultado |
|---|---|
| `npm run build` | OK. El primer intento cayó por un fallo nativo de Windows en un worker (`0xC0000409`), después de compilar y pasar TypeScript. El reintento con `.next` limpio fue correcto, y también el build final tras ajustar la tabla |
| `npx tsc --noEmit` | OK |
| `npm run lint -- --max-warnings 0` | OK: 0 errores y 0 advertencias. Se quitó el import `TRADEMARK_DISPLAY`, que había quedado sin uso en `TransparencySection.tsx` |
| Playwright completo (`BASE_URL=http://localhost:3102`) | **137 aprobadas y 2 omitidas por diseño**: el barrido responsive corre solo en desktop, y la comprobación de `public/` es solo local. Esta última se ejecutó aparte: **1 aprobada** |
| Regresión TM-001 | OK: sin ®, «registered» ni 99382778. Serial y enlace presentes |
| Regresión DOC-001 | OK: el PPM conserva el SHA-256 `a5e17bf9…`, 54 páginas y 11 608 596 bytes. `public/` solo contiene los documentos publicados, idénticos a los aprobados |
| Regresión SEO-002 | OK: JSON-LD, footer simplificado, menciones NITRICX™ y metadata |
| `git diff --check` | OK |
| Control negativo | Las 6 pruebas nuevas o actualizadas **fallan contra producción** (`bf1be52`, todavía con «Pending» y los archivos antiguos) y pasan con la rama: detectan exactamente lo corregido |

### 6.1 Pruebas añadidas o modificadas (`tests/seo/trademark.spec.ts`)

| # | Requisito | Prueba |
|---|---|---|
| 1 | No destacar el estado pendiente | `no page stresses that the NITRICX trademark application is pending`: ninguna URL del sitemap, ni Investors EN/ES, ni **Documents EN/ES** contiene pending, awaiting examination, en trámite, pendiente de registro ni solicitud pendiente |
| 2 | Credentials conserva el serial y el enlace | `credentials card shows the application, serial and USPTO record link (en, es)`: etiqueta nueva, serial y enlace exacto con `target="_blank"` y `rel="noopener noreferrer"` |
| 3 | Nunca afirmar un registro concedido | `FORBIDDEN` ampliado con U.S. Reg. No, Registration No., federally registered, registro federal, registered trademark of Palumbo, marca registrada de Palumbo y «NITRICX™ is/es (a) registered / marca registrada» |
| 4 | Marcas de terceros intactas | `trademark texts are neutral and third-party marks stay intact`: textos exactos de §3.2 más S7® y Bluava® |
| 5 | Recursos retirados | `retired graphic assets are neither served nor referenced`: 404 sin `image/*` ni `video/*`, y sin referencias en páginas, sitemap, image sitemap ni robots |
| 6 | Funcionalidad EN/ES | Suite completa: navegación, documentos, identidad, desktop y mobile |
| 7 | PPM intacto | `tests/seo/documents.spec.ts` (hash, páginas y tamaño) |
| — | Roadmap | `the investors roadmap does not list the trademark application`: el roadmap EN/ES no contiene el hito y conserva sus cuatro periodos (§12) |

También se actualizó `tests/README.md`.

## 7. Evidencia visual

`docs/implementation/evidence/TM-002/` (26 JPG, 2,8 MB). Se capturó con Playwright Chromium: desktop a 1440×900 y mobile en Pixel 7.

- `before-desktop-{en,es}-*.jpg`: producción (`bf1be52`)
- `after-desktop-{en,es}-*.jpg`: la rama (build local)
- `after-mobile-{en,es}-*.jpg`: Credentials, Brand Protection y roadmap

Secciones: `home-credentials`, `ingredients-brand-protection`, `investors-hero`, `investors-table` e `investors-roadmap`. En algunos recortes el navbar fijo queda superpuesto y el título de la tabla aparece a media animación. Es un efecto de la captura, no del sitio.

## 8. ¿Cumple el objetivo comercial?

Sí. Comprobado sobre el HTML renderizado y las capturas:

- El visitante ve **NITRICX™** en todas partes, y la palabra «pending» / «en trámite» ya no aparece en ninguna página.
- La transparencia se mantiene: Credentials sigue mostrando «U.S. Trademark Application», el serial 50255598 y el enlace al expediente oficial, donde se puede consultar el estado real.
- No hay ninguna afirmación de registro: ni ®, ni «Registered», ni «Marca Registrada». La expresión «application filed» implica por sí misma que no se trata de un registro.
- No se modificó la maquetación: la tabla sigue en una línea y los textos cambiados tienen una longitud similar o menor.

## 9. Pendientes consolidados (no se inicia ninguna implementación)

| # | Tipo | Asunto | Prioridad | Impacto | Recomendación / responsable |
|---|---|---|---|---|---|
| 1 | Legal | **PPM con un trademark desactualizado** («License 99382778 registered before the USPTO… 9/9-2025», DOC-001 §14 #5) | **Alta** | Contradice el sitio y afirma un registro | Lo gestionarán Giovanni y los responsables legales. El PDF publicado no cambia (§12) |
| 2 | Negocio | **Roadmap de Investors desactualizado.** A 2026-12-18, la Fase 2 («Q1–Q2 2026») sigue «In Progress» y la Fase 3 («Q3–Q4 2026»), «Planned». No se han verificado producción, Republic Bank, acuerdos ni Serie A | **Alta** | Material para inversionistas | El fundador debe confirmar los estados y las fechas. Este ticket solo retiró el hito de la marca; no se tocaron fases, fechas, financiamiento ni distribución |
| 3 | Legal | Redacción para inversionistas: «application filed» es exacto, pero ya no dice expresamente que está pendiente de examen | Media | Divulgación a inversionistas | El asesor legal debe confirmarlo. El estado real sigue en `lib/trademark.ts` y en el expediente enlazado desde Credentials |
| 4 | Legal | Solicitud anterior 99382778 (con CBD en los productos) | Media | Historial de marca | El área legal debe confirmar su estado (abandonada o vigente). TM-001 no pudo verificarlo (HTTP 403) |
| 5 | Legal / gráfico | Arte de impresión de las latas físicas | Media | Si la lata impresa lleva ®, contradice el sitio | Revisarlo con el fabricante (SEO-002 §14.5 #1) |
| 6 | Gráfico | `source/{black,blueberry,coconut,grape}.png` con ® | Baja | Solo si se reutilizan | Se conservan como históricos. Usar los recursos aprobados de §5.2. No se generarán imágenes nuevas por ahora |
| 7 | Gráfico | Logo vectorial (SVG) | Baja | Impresos y redes | Aplazado por el CTO (§5.2) |
| 8 | Gráfico | Marca de agua (✦) en el video del hero | Baja | Estética | Fuera de alcance (SEO-002 §14.4) |
| 9 | Técnico | Limpieza de los demás recursos no usados de `public/` (§4.2) | Baja | Higiene; URLs públicas sin uso y sin problema de marca | Ticket aparte, con aprobación |
| 10 | Técnico | Caché tras el despliegue: `/images/*` tiene `max-age=86400` y `stale-while-revalidate` | Baja | Algunos navegadores podrían ver copias antiguas de los archivos retirados durante un tiempo | Tras desplegar, comprobar con `curl -I` que las 5 URLs responden 404 |
| 11 | Técnico | Build local en Windows: el worker de Next.js cae a veces con `0xC0000409` | Baja | Solo afecta al entorno local de Windows; el siguiente intento compila bien | Sin acción. El build oficial se hace en Docker en el servidor |
| 12 | Técnico | La prueba e2e de teclado de Documents (mobile) falló una vez y pasó en 6 de 6 repeticiones y en la ejecución siguiente | Baja | Prueba inestable, sin relación con este cambio | Vigilarla. Si se repite, estabilizar sus esperas en un ticket aparte |
| 13 | Infraestructura | La integración de Vercel sigue activa (check del PR) y no es producción | Baja | Ruido en los PR | Desconectarla está documentado, pero no autorizado (CLAUDE.md) |

## 10. Archivos modificados

| Archivo | Cambio |
|---|---|
| `lib/trademark.ts` | Etiquetas neutrales y texto legal sin la oración de estado. Comentario de TM-002 |
| `components/pages/ingredients/TransparencySection.tsx` | Brand Protection EN/ES. Import sin uso eliminado |
| `components/pages/investors/InvestorsHero.tsx` | Introducción e indicador EN/ES |
| `components/pages/investors/DifferentiatorSection.tsx` | Fila IP Protection EN/ES |
| `components/pages/investors/RoadmapSection.tsx` | Hito de la marca retirado del roadmap (EN/ES) |
| `lib/seo/pages.ts` | Meta description de Investors EN/ES |
| `public/…` (5 archivos) | Eliminados (§4.1) |
| `tests/seo/trademark.spec.ts`, `tests/README.md` | Pruebas de TM-002 |
| `docs/implementation/TM_002_…_REPORT.md`, `docs/implementation/evidence/TM-002/` | Este informe y la evidencia |

Sin cambios: hero video, PDF del PPM, Documents Center, políticas noindex, diseño, identidad visual, dependencias, AWS, Docker, nginx, SSL y DNS.

## 11. Decisión: **GO** (aprobado por el CTO)

Motivos:

- El objetivo comercial se cumple (§8) sin alterar el estado jurídico ni afirmar un registro.
- Todas las validaciones pasan (§6 y §12) y el control negativo demuestra que las pruebas detectan la regresión.
- Las regresiones de TM-001, DOC-001 y SEO-002 están intactas, y el cambio es pequeño y reversible.

Los pendientes de §9 no bloquean este cambio. Los #1 y #2 deben resolverse antes de compartir de nuevo material con inversionistas. Autorizado: commit, push y PR. **No** autorizado: merge ni despliegue.

## 12. Ajustes tras la revisión del CTO (2026-12-18)

| # | Instrucción | Resultado |
|---|---|---|
| 1 | Retirar el hito USPTO del roadmap en ambos idiomas, sin cambiar fases, fechas, financiamiento ni distribución | **Hecho.** La solicitud sigue documentada en el hero, el indicador, la tabla, la metadata y Credentials. Prueba: `the investors roadmap does not list the trademark application` |
| 2 | Incluir `/en/documents` y `/es/documents` en las comprobaciones | **Hecho.** `NOINDEX_PAGES` (Investors y Documents, EN/ES) se suma a las URLs del sitemap en las 5 comprobaciones de página: ®/registrado/99382778, footer, forma «NitricX™», «pending» y referencias a los recursos retirados |
| 3 | Mantener `source/` como histórico, sin imágenes ni vectoriales nuevos | **Hecho.** No se modificó ni se generó nada (§5) |
| 4 | Consolidar los pendientes | **Hecho** (§9) |
| 5 | Evidencias y validación focalizada | Se regeneraron `after-{desktop,mobile}-{en,es}-investors-roadmap.jpg`. **Build** OK; el worker de Windows cayó con `0xC0000409` en el primer intento y compiló bien en el siguiente (§9 #11). **tsc** OK. **Lint** con `--max-warnings 0`: OK. **Playwright focalizado** (`seo/trademark`, `seo/documents`, `seo/metadata`, `e2e/documents`, `e2e/identity`): **55 aprobadas y 2 omitidas por diseño**. Una primera pasada tuvo un fallo intermitente en la prueba de teclado de mobile (§9 #12), que después pasó 6 de 6 veces. Comprobaciones solo locales de `public/` y de la fuente del PPM: **2 aprobadas** |
| 6 | Confirmar que el PPM está intacto | **Confirmado.** `public/documents/nitricx-prospectus-investment-agreement.pdf` tiene el SHA-256 `a5e17bf9f77a56c9917aa956b11735a7d9e1f7ddcdbc6dcadbe926603196376a`, idéntico a la fuente aprobada (54 páginas, 11 608 596 bytes). Ningún archivo del PPM ni de Documents Center aparece en el diff |
