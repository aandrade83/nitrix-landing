# DOC-001 — Centro de Documentos y Recursos de NITRICX

Fecha: 2026-12-14 · Rama: `feat/documents-center` (desde `origin/main` @ `821f84d`) · Estado: **implementado y validado localmente con el PPM real; listo para un único despliegue en cuanto se autorice la publicación del PDF**. Sin commit, push, PR, merge ni despliegue.

## 1. Objetivo y decisiones

Crear la sección **Documents / Documentos**, donde clientes, socios e inversionistas pueden ver o descargar los documentos autorizados con un solo clic.

Decisiones del propietario (2026-12-14):

1. El primer despliegue de Documents incluye el **Prospectus & Investment Agreement (PPM)** real y completamente funcional. No se despliega una sección vacía.
2. **Indexación**: la documentación de inversión queda fuera de los resultados de Google. Documents se marca `noindex, follow` y queda fuera del sitemap; el PDF se sirve con `X-Robots-Tag: noindex`. Las políticas SEO del resto del sitio no cambian.
3. **Visibilidad**: los accesos (menú, menú móvil, footer, CTA en Investors) aparecen automáticamente cuando hay al menos un documento publicado, y se ocultan si el catálogo queda vacío.
4. El PDF **no se sube al repositorio remoto ni se despliega** hasta recibir la confirmación expresa de que esta versión está autorizada para publicación pública, incluidas las autorizaciones legales y contractuales (§10).

## 2. Estado del repositorio

| Verificación | Resultado |
|---|---|
| Rama | `feat/documents-center` (sin rama adicional) |
| Base | `821f84d` = `origin/main` al inicio (`rev-list --left-right --count` → `0 0`) |
| Commits nuevos | ninguno |
| Cambios de TM-001, SEO, i18n, Docker/AWS | preservados |

## 3. Arquitectura

### 3.1 Catálogo centralizado: `lib/documents.ts`

Es la única fuente de verdad y solo se usa en el servidor; también lo importa `next.config.ts` para generar las cabeceras.

- **`DocumentResource`**: `id`, `category`, `title` y `description` en EN/ES, `issuer`, `resourceType` (`pdf` | `video` | `external-link`), `filePath` o `externalUrl`, `downloadFileName`, `thumbnail`, `fileSize`, **`sha256`**, `pageCount`, `language`, `publishedDate` (opcional, solo si el emisor la confirma), `publicationStatus` (`published` | `pending-approval` | `draft`), **`indexing`** (opcional) y `sortOrder`.
- **Categorías**: Investor Documents, Corporate Documents, Product Information, Scientific Resources, Certifications, Videos. Solo se muestran las que tienen recursos publicados.
- **Validación en build** de cada recurso publicado: textos completos; el archivo y la portada existen en `public/`; tamaño exacto; **SHA-256 idéntico al aprobado**. Si algo no coincide, **el build falla**, así que nunca puede publicarse una tarjeta rota, un enlace muerto ni un PDF distinto del aprobado. Verificado: el build se detiene si el PDF falta o si cambia en un byte.
- **Navegación** (`DOCUMENTS_CENTER.navigation`): `"when-available"` muestra los enlaces solo cuando hay recursos publicados; `"always"` los muestra también con el catálogo vacío.

### 3.2 Política de indexación (configurable por página, categoría y documento)

| Nivel | Configuración | Valor actual | Efecto |
|---|---|---|---|
| Página Documents | `DOCUMENTS_CENTER.pageIndexing` | `"noindex"` | `<meta name="robots" content="noindex, follow">` en `/en/documents` y `/es/documents`; nunca en el sitemap |
| Archivos por defecto | `DOCUMENTS_CENTER.defaultFileIndexing` | `"noindex"` | `X-Robots-Tag: noindex` en **toda** respuesta bajo `/documents/*` y `/images/documents/*`, incluso para un archivo que no esté en el catálogo |
| Categoría | `documentCategories[].indexing` | Investor Documents: `"noindex"` | Política de los archivos de la categoría |
| Documento | `DocumentResource.indexing` | sin definir (hereda de la categoría) | Excepción para un archivo concreto |

`documentRobotsHeaders()` genera las reglas de `headers()` en `next.config.ts`: primero las reglas generales y después una por cada archivo publicado. En Next.js, cuando dos reglas fijan la misma cabecera, gana la última, así que la política más específica prevalece. Un documento indexable recibiría `X-Robots-Tag: all`.

`robots.txt` **no cambia y no bloquea** `/documents`: los buscadores necesitan poder rastrear la página y el PDF para leer las directivas `noindex`.

> **noindex no es confidencialidad ni control de acceso.** Solo pide a los buscadores que no muestren la página o el archivo en sus resultados. Cualquier persona con la URL puede abrir y descargar el PDF, y otros sitios pueden enlazarlo o redistribuirlo. Publicar el PPM en `public/` equivale a hacerlo **público**. Si en el futuro se requiere documentación restringida, hará falta un sistema real de control de acceso en un ticket aparte.

### 3.3 Página y componentes

| Archivo | Función |
|---|---|
| `app/[lang]/documents/page.tsx` | `/en/documents` y `/es/documents` (SSG). Metadata localizada; JSON-LD limitado a `WebPage` + breadcrumb, sin datos del documento |
| `components/pages/documents/DocumentsHero.tsx` | Eyebrow, título y descripción, con el mismo diseño que los demás heroes |
| `components/pages/documents/DocumentLibrary.tsx` | Agrupa por categoría, o muestra el estado vacío localizado |
| `components/pages/documents/DocumentCard.tsx` | Tarjeta reutilizable (Server Component, sin JS): portada, título, emisor, descripción, formato, páginas, tamaño, idioma, **View PDF** y **Download PDF**, y el aviso "Document available in English." / "Documento disponible en inglés." |

`/documents` sin idioma usa la redirección existente del proxy (307).

### 3.4 Visualización y descarga

- **Ver**: la portada, el título y *View PDF / Ver PDF* enlazan directamente al PDF con `target="_blank" rel="noopener noreferrer"`, que abre el visor nativo del navegador. Sin modales, iframes ni servicios externos.
- **Descargar**: *Download PDF / Descargar PDF* es un enlace aparte con `download="nitricx-prospectus-investment-agreement.pdf"`. Descarga sin abrir pestañas.
- **Rendimiento**: el PDF (11.1 MB) se solicita **solo** al hacer clic. Se usan `<a>` normales, sin prefetch; no hay iframe, embed ni object. La portada se sirve con `next/image` en tamaños responsivos.
- **Accesibilidad**: nombres accesibles descriptivos, orden de tabulación título → View → Download, foco visible; la portada queda fuera del orden de tabulación.

### 3.5 Navegación

| Lugar | Cambio |
|---|---|
| Header desktop y menú móvil | "Documents / Documentos" después de Investors |
| Footer | "Documents / Documentos" después de Investors |
| Investors | Botón "View Investor Documents / Consultar documentos para inversionistas" → `/[lang]/documents#investor-documents`, solo si hay documentos de inversionistas publicados |

**Espaciado del header**: con el sexto enlace, en español, los enlaces quedaban pegados al logo y al selector de idioma a 768 y 1024 px. Cuando Documents es visible, el espacio entre enlaces pasa a `gap-3` (768–1023 px) y `gap-5` (1024–1279 px); desde 1280 px se mantiene el `gap-8` original. Si Documents se oculta, se restauran las clases originales exactas (`gap-6 lg:gap-8`).

### 3.6 SEO del resto del sitio: sin cambios

Comprobado en el contenedor: home `index, follow`, Investors `noindex, nofollow` (igual que antes), `robots.txt` idéntico, sitemap e image sitemap sin `/documents`, canonical y hreflang intactos, y TM-001 intacto (NITRICX™, 50255598, sin 99382778 ni ®).

## 4. El documento

### 4.1 Integridad

| | Valor |
|---|---|
| Fuente | `D:\OneDrive\Documents\PROJECTS\NITRICX\source\NitricX - PPM  Agreement.pdf` (no se modificó: mismo hash antes y después) |
| Copia publicada | `public/documents/nitricx-prospectus-investment-agreement.pdf` |
| SHA-256 (fuente = copia = imagen Docker = bytes servidos) | `a5e17bf9f77a56c9917aa956b11735a7d9e1f7ddcdbc6dcadbe926603196376a` |
| Tamaño | 11,608,596 bytes (11.1 MB), sin comprimir ni modificar |
| Páginas | 54 (Carta, 612×792 pt), PDF 1.4, sin cifrado, sin errores de renderizado |
| Idioma / emisor | inglés / Palumbo Arosemena Holdings LLC |
| Content-Type servido | `application/pdf`, sin `Content-Disposition: attachment` (se puede ver en el navegador) |

Metadata interna del PDF (no modificada): Title "INTERNATIONAL INVESTMENT OFFERING-1", Author "GIANN PALUMBO", Creator "'Designrr.io", Producer "GPL Ghostscript 10.05.0", fechas 2026-05-12. **Los visores muestran ese Title en la pestaña** (ver `pdf-viewer-chrome.png`). Cambiarlo exige modificar el PDF, así que queda a decisión del propietario.

### 4.2 Portada

`public/images/documents/nitricx-ppm-cover.webp`: página 1 del PDF renderizada con PyMuPDF a 960×1243 px (misma proporción que la página Carta), WebP con calidad 82, **40,722 bytes**. `next/image` genera las variantes de 128–192 px CSS para cada densidad de pantalla.

### 4.3 Catálogo

`id: nitricx-ppm-agreement`, categoría `investor`, títulos "NitricX — Prospectus & Investment Agreement" / "NitricX — Prospecto y Acuerdo de Inversión", `publicationStatus: "published"`.

### 4.4 Fixtures eliminados

Se eliminaron todos los elementos ficticios usados durante el desarrollo: `lib/documents-fixtures.ts`, `tests/fixtures/`, los scripts `build:fixtures`, `test:fixtures` y `fixtures:remove` (`package.json` vuelve a ser idéntico a `main`), las entradas de `.gitignore` (idéntico a `main`) y las capturas del fixture. Una prueba verifica que no queda ningún documento ficticio en el sitio.

## 5. Protección hasta la autorización

Durante el desarrollo, el PDF, su portada y las capturas que muestran el documento estuvieron excluidos de Git con **`.git/info/exclude`**, un archivo local del clon que no se versiona ni se sube. Así, ni un `git add -A` ni un commit del código podían incluirlos por accidente.

Con la autorización de commit, push y PR (14-12-2026) se retiraron de esa exclusión **solo** el PDF y la portada, que se versionan en el commit de DOC-001. Siguen excluidas las capturas sensibles:

```
/docs/implementation/evidence/DOC-001/local-only/
```

**Efecto de seguridad**: el catálogo declara el PPM publicado, por lo que un build sin el PDF **falla**. Si el código llegara al servidor sin el PDF, la imagen candidata no se construiría y producción seguiría con el contenedor actual (`DEPLOY_RUNBOOK.md`, paso D). Nunca se desplegaría una tarjeta con un enlace roto.

## 6. Archivos

**Modificados (12):** `app/[lang]/investors/page.tsx`, `app/[lang]/layout.tsx`, `app/robots.ts` (solo un comentario; la salida de robots.txt es idéntica), `app/sitemap.ts`, `components/layout/Footer.tsx`, `components/layout/Navbar.tsx`, `components/pages/investors/InvestorCTA.tsx`, `lib/seo/metadata.ts`, `lib/seo/pages.ts`, `lib/seo/routes.ts`, `next.config.ts` (cabeceras `X-Robots-Tag`), `tests/README.md`.

**Nuevos:** `public/documents/nitricx-prospectus-investment-agreement.pdf` (copia idéntica, SHA-256 verificado también sobre el blob de Git), `public/images/documents/nitricx-ppm-cover.webp`, `lib/documents.ts`, `app/[lang]/documents/page.tsx`, `components/pages/documents/{DocumentsHero,DocumentLibrary,DocumentCard}.tsx`, `tests/seo/documents.spec.ts`, `tests/e2e/documents.spec.ts`, 8 capturas en `docs/implementation/evidence/DOC-001/`, este informe.

**Nuevos, solo locales (`.git/info/exclude`):** 8 capturas en `docs/implementation/evidence/DOC-001/local-only/`.

Sin cambios en `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `proxy.ts`, `package.json`, `.gitignore`, ni en AWS, nginx, DNS o SSL. No se usó Vercel.

## 7. Validaciones (con el PDF real)

Desde una copia limpia fuera de OneDrive (`git ls-files` + `npm ci` + el PDF y la portada copiados aparte).

| Validación | Resultado |
|---|---|
| `npx tsc --noEmit` | 0 errores |
| `npm run lint` | 0 errores, 0 advertencias |
| `npm run build` | OK (incluye la verificación de tamaño y SHA-256) |
| Build sin PDF / con PDF alterado | Falla con un mensaje claro (comprobado) |
| `git diff --check` | OK |
| Playwright, build local (`next start`) | **125 passed, 1 skipped** (126 pruebas) |
| Playwright contra el contenedor Docker | **124 passed, 2 skipped** |

Omisiones intencionales: el barrido responsive corre una sola vez (proyecto desktop), y la revisión de archivos de `public/` solo corre contra un build local.

Comprobaciones específicas, todas en verde:

| Requisito | Verificación |
|---|---|
| Integridad SHA-256 | Catálogo = archivo en `public/` = bytes servidos por HTTP = archivo en la imagen Docker |
| Content-Type | `application/pdf`, `Content-Length` 11608596 |
| Visualización | Portada, título y View PDF abren una pestaña nueva con un clic (Chromium); visor nativo de Chrome y Edge con las 54 páginas |
| Descarga | Evento de descarga, nombre `nitricx-prospectus-investment-agreement.pdf`, 11,608,596 bytes guardados, sin abrir pestañas |
| Navegación EN/ES | Header, menú móvil, footer, cambio de idioma sin salir de Documents, CTA en Investors |
| Rutas | `/documents` → 307 al idioma; `/en/documents` y `/es/documents` → 200 |
| Responsive | Sin desbordamiento ni colisiones en el header entre 360 y 1440 px, en EN y ES |
| Indexación | Documents `noindex, follow`; PDF y portada `X-Robots-Tag: noindex`; fuera del sitemap; robots.txt sin bloqueos |
| PDF en la carga inicial | Ninguna petición `.pdf` al cargar, desplazar o pasar el ratón por la tarjeta |
| TM-001 | Sin regresiones (suite de trademark + pruebas de Documents) |
| Documentos ficticios | Ninguno en páginas, archivos ni imagen |
| Teclado | Orden título → View → Download, Enter abre o descarga |

### Navegadores

| Navegador | Cobertura |
|---|---|
| Chromium (Playwright), desktop 1440×900 y Pixel 7 emulado | Suite completa |
| Google Chrome y Microsoft Edge instalados | PDF real abierto en el visor nativo |
| Safari (macOS/iOS), Firefox, Android real | **No probados directamente** (equipo Windows, sin WebKit ni dispositivos). Usan estándares HTML compatibles (`target="_blank"`, `download` del mismo origen). Se recomienda verificarlos manualmente en un iPhone tras el despliegue |

### Incidentes

- La sesión anterior se interrumpió porque `npm ci` se quedó sin memoria virtual de Windows (procesos ajenos al proyecto). No se cambió ninguna configuración del sistema.
- `NoFallbackError` en el log del servidor: aviso conocido y no bloqueante (`DEPLOY_RUNBOOK.md`).
- `/documents` (la redirección 307) también lleva `X-Robots-Tag: noindex`, porque la regla `/documents/:path*` incluye la ruta base. No tiene efecto práctico: redirige a una página que ya es `noindex`.

## 8. Validación Docker

Imagen equivalente a producción, con contexto `git ls-files` + PDF + portada:

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://www.nitricx.com -t app-nitricx:doc001-candidate-local .
docker run -d --rm --name nitricx-doc001-candidate -p 127.0.0.1:3101:3000 app-nitricx:doc001-candidate-local
BASE_URL=http://127.0.0.1:3101 npx playwright test     # 124 passed, 2 skipped
```

| Verificación | Resultado |
|---|---|
| Inicio | "✓ Ready" |
| PDF en la imagen | uno solo, `/app/public/documents/nitricx-prospectus-investment-agreement.pdf`, SHA-256 correcto |
| Fixtures, `tests/`, otros PDF | ninguno |
| `/documents/nitricx-prospectus-investment-agreement.pdf` | 200, `application/pdf`, 11608596 bytes, `X-Robots-Tag: noindex` |
| `/images/documents/nitricx-ppm-cover.webp` | 200, `image/webp`, `X-Robots-Tag: noindex` |
| Robots de Documents / Investors / home | `noindex, follow` / `noindex, nofollow` / `index, follow` |
| Sitemap | sin `/documents` |

Después se detuvo el contenedor y se eliminó la imagen candidata. No se tocó ningún otro contenedor.

**nginx**: las cabeceras se generan en la aplicación (Next.js), no en nginx. Como nginx actúa de proxy inverso, deberían llegar sin cambios. No se modificó ni se propone modificar nginx. Tras el despliegue hay que confirmarlo en producción (§11, paso 6). Si nginx sirviera `/documents/` directamente desde el disco, habría que proponer una regla equivalente **antes** de aplicarla.

## 9. Evidencia visual

Capturas del build de producción local con el documento real, sin animaciones a medias (`reducedMotion: "reduce"`), desplazando antes de capturar y recortando por debajo del navbar fijo.

**Versionables** (`docs/implementation/evidence/DOC-001/`, sin contenido del documento):

| Archivo | Contenido |
|---|---|
| `menu-desktop-en.png`, `menu-desktop-es.png` | Header con Documents / Documentos (1440 px) |
| `menu-mobile-en.png`, `menu-mobile-es.png` | Menú móvil (Pixel 7) |
| `investors-cta-desktop-en.png`, `investors-cta-desktop-es.png` | Botón hacia Documents en Investors |
| `header-es-768.png`, `header-es-1024.png` | Header en español en los anchos críticos |

**Solo locales** (`evidence/DOC-001/local-only/`, excluidas de Git hasta la autorización):

| Archivo | Contenido |
|---|---|
| `documents-desktop-en.png`, `documents-desktop-es.png` | Página Documents en escritorio |
| `documents-mobile-en.png`, `documents-mobile-es.png` | Página Documents en móvil |
| `document-card-desktop-en.png`, `document-card-desktop-es.png` | Tarjeta con la portada real |
| `pdf-viewer-chrome.png`, `pdf-viewer-msedge.png` | PDF abierto con un clic en el visor nativo |

## 10. Observaciones sobre el contenido del PPM (no modificado)

El documento se publica **tal cual**. No se modificó su contenido. Antes de autorizar la publicación conviene revisar:

| Página(s) | Observación |
|---|---|
| 5 | **Trademark desactualizado**: "The Trademark License number is 99382778 registered before the USPTO … (9/9-2025)". Contradice el sitio tras TM-001 (solicitud 50255598, en trámite, no registrada). Revisado visualmente |
| 54 | Lata con el símbolo **®**, que no corresponde a una marca en trámite. Incluye datos de contacto del CEO y menciona Palumbo Corporate Strategies. Revisado visualmente |
| 12–14 | **Confidencialidad**: acuerdo de confidencialidad con Power Brands |
| 20–21 | **Confidencialidad**: disposiciones del contrato de producción |
| 2–3 | Afirmaciones sobre **retornos de inversión** |
| 8–9 | **Formulaciones**, cantidades y costos de producción |
| 50 | **Proyecciones financieras** 2026 |
| 53 | **Datos bancarios** corporativos y formulario de inversión |
| Metadata | Title interno "INTERNATIONAL INVESTMENT OFFERING-1", visible en la pestaña del visor |
| Oferta | Publicar el PPM en internet puede equivaler a **promocionar públicamente una oferta de inversión**. Confirmar con asesoría legal que la modalidad aplicable lo permite (por ejemplo, limitaciones de solicitud general en ofertas privadas) |

Las páginas 12–14, 20–21, 2–3, 8–9, 50 y 53 se citan según la revisión previa del propietario. Como el PDF es casi todo imagen, no se verificaron una por una.

## 11. Procedimiento de despliegue (un único despliegue con el PDF)

**Requisito previo:** confirmación expresa de la autorización (§12).

1. **Retirar la exclusión local** (hecho el 14-12-2026): se eliminaron de `.git/info/exclude` las dos líneas del PDF y la portada. Las capturas `local-only/` siguen excluidas.
2. **Verificar** que la copia sigue intacta: `sha256sum public/documents/nitricx-prospectus-investment-agreement.pdf` debe dar `a5e17bf9…376a`.
3. **Commit** en `feat/documents-center` con el código, el PDF y la portada (el PDF ocupa ~11.6 MB en el historial de Git); push y PR hacia `main`; revisión y merge.
4. **Despliegue AWS** según [`docs/audits/DEPLOY_RUNBOOK.md`](../audits/DEPLOY_RUNBOOK.md), secciones A–F: preparación, respaldo de la imagen actual, `git pull --ff-only`, imagen candidata (el build verifica tamaño y SHA-256 del PDF), validación por túnel SSH con `BASE_URL=… npm run test:seo` (esperado: **124 passed, 2 skipped**) y `docker compose up -d --no-build --no-deps --force-recreate nitricx`. Solo se toca el servicio `nitricx`.
5. **Verificación funcional** en `https://www.nitricx.com/en/documents` y `/es/documents`: abrir y descargar el PDF, incluso desde un iPhone.
6. **Verificación de cabeceras a través de nginx**:
   ```bash
   curl -sI https://www.nitricx.com/documents/nitricx-prospectus-investment-agreement.pdf | grep -i -E "^HTTP|content-type|content-length|x-robots-tag"
   # HTTP/2 200 · content-type: application/pdf · content-length: 11608596 · x-robots-tag: noindex
   curl -s https://www.nitricx.com/en/documents | grep -o '<meta name="robots"[^>]*>'   # noindex, follow
   ```

## 12. Rollback

- **Contenedor** (runbook, G.1): volver a etiquetar la imagen de respaldo como `app-nitricx:latest` y recrear el servicio `nitricx`, sin recompilar. Restaura el sitio anterior completo, sin Documents.
- **Retirar solo el PPM** manteniendo Documents: poner `publicationStatus: "pending-approval"` en `lib/documents.ts` **y eliminar** el PDF y la portada de `public/`; después, commit y despliegue normal. Con el catálogo vacío, los enlaces de navegación y el CTA desaparecen solos. Cambiar solo el estado sin borrar el archivo **no basta**: el PDF seguiría accesible por su URL.
- Un archivo ya publicado puede seguir circulando aunque se retire (descargas, cachés, reenvíos).

## 13. Confirmaciones pendientes para publicar

| # | Confirmación | Responsable |
|---|---|---|
| 1 | Autorización expresa de **esta versión** del PPM (SHA-256 `a5e17bf9…376a`) para publicación pública, aceptando las observaciones de §10 o sustituyéndola por una versión corregida (en ese caso se repite §4 con el nuevo archivo) | Propietario |
| 2 | Visto bueno legal sobre la **promoción pública** de la oferta de inversión bajo la modalidad aplicable | Asesoría legal |
| 3 | Consentimiento de las **partes contractuales** cuyas cláusulas confidenciales aparecen en el documento (Power Brands, contrato de producción) | Propietario / partes |
| 4 | Conformidad con publicar los **datos bancarios** (p. 53), las **proyecciones** (p. 50) y las **formulaciones y costos** (pp. 8–9) | Propietario |
| 5 | Aceptar que el PDF muestra datos de trademark anteriores a TM-001 (p. 5, p. 54) | Propietario |
| 6 | Autorización para commit, push, PR, merge y despliegue | Propietario |

**Estado (14-12-2026):** el propietario aprobó la implementación técnica y autorizó commit, push y PR con el PDF y la portada, condicionados a las autorizaciones de publicación (1–5). El merge y el despliegue en AWS siguen pendientes de autorización expresa; el despliegue será manual, con el mismo procedimiento que TM-001.
