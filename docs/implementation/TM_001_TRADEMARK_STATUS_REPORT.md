# TM-001 — Actualización del estado de la marca NITRICX

Fecha: 2026-12-14 · Rama: `fix/trademark-status-update` (creada desde `origin/main` @ `7be5da3`) · Estado: **implementado, pendiente de revisión y merge**

## 1. Objetivo

Reflejar en el sitio la nueva solicitud de marca NITRICX ante la USPTO (Serial No. 50255598), eliminar las referencias a la solicitud anterior (99382778) y retirar toda afirmación de que NITRICX es una marca **registrada**, porque se trata de una **solicitud en trámite**.

## 2. Verificación oficial USPTO

### 2.1 Solicitud 50255598: verificada

Consultada directamente en TSDR (`https://tsdr.uspto.gov/statusview/sn50255598`, HTTP 200), página generada por TSDR el 2026-12-14 16:29:52 EST:

| Campo | Valor oficial |
|---|---|
| Marca | NITRICX (Standard Character Mark) |
| US Serial Number | 50255598 |
| Application Filing Date | Dec. 07, 2026 |
| Register | Principal |
| TM5 Common Status | **LIVE/APPLICATION/Awaiting Examination** |
| Status | New application awaiting assignment to an examining attorney |
| Bienes | Sports drinks, clase internacional 032 |
| Base | Intent to use (ITU): Sí · Use: No |
| Titular | Palumbo Arosemena Holdings (Limited Liability Company, Wyoming) |
| Historial | Dec. 07, 2026: NEW APPLICATION ENTERED / APPLICATION FILING RECEIPT MAILED |

Conclusión: el número corresponde efectivamente a NITRICX, el titular coincide con el indicado en el sitio y el estado es **solicitud pendiente**, no registro. Por eso se usa ™ y nunca ®.

La fecha del 7 de diciembre de 2026, aportada por fuentes secundarias, queda **confirmada** y se guarda en `lib/trademark.ts` (`filingDate`). No se muestra en la interfaz porque el texto aprobado del ticket no la incluye.

El enlace público usado en el sitio es la URL indicada en el ticket (vista de estado TSDR del expediente específico), no la página principal de uspto.gov.

### 2.2 Solicitud 99382778: no verificable

`https://tsdr.uspto.gov/statusview/sn99382778` respondió **HTTP 403** (acceso denegado) en el momento de la consulta, por lo que no se pudo confirmar su estado (vigente, abandonada, etc.).

Decisión: eliminar todas sus apariciones públicas, conforme al ticket. En ningún caso existía evidencia de que estuviera registrada, y el sitio afirmaba «Registered Trademark» y «License №99382778», ambos incorrectos (una solicitud no es una licencia).

## 3. Auditoría de referencias

Se buscaron en `app/`, `components/`, `lib/`, `public/` y `tests/`: `99382778`, `50255598`, `NITRICX®`, `NitricX®`, `NITRIC X®`, `Registered Trademark`, `Trademark Registered`, `Marca Registrada`, `License No.`/`License №`, `USPTO`, `September 9, 2025`/`09 / 09 / 2025`, `trademark`, `registered`, `registrada`, `patent`, `intellectual`.

| Ubicación | Antes | Acción |
|---|---|---|
| `components/sections/CredentialsSection.tsx` (tarjeta USPTO) | «NITRIC X™ · Registered Trademark · License №99382778 · Filed 09 / 09 / 2025» (y ES) | Texto del ticket: NITRICX™ · Trademark Application Pending · U.S. Application Serial No. 50255598 · enlace «View official USPTO record ↗» (y ES) |
| Credentials, texto introductorio | «Trademarked.» / «Marca registrada.» | «U.S. trademark application filed.» / «Solicitud de marca presentada en EE. UU.» |
| Credentials, texto legal | «…registered before the United States Patent and Trademark Office» | Estado de solicitud en trámite, con número |
| `components/layout/Footer.tsx` | (no existía) | Línea legal discreta EN/ES con el número enlazado al expediente |
| `components/pages/ingredients/TransparencySection.tsx` | «Trademarked Formula: NITRIC X™ is a USPTO-registered trademark. The formula is protected intellectual property.» (y ES) | «Brand Protection: A U.S. trademark application for NITRICX™ is pending before the USPTO (Serial No. 50255598).» (ver §4) |
| Ingredients, texto legal | «NITRIC X™ and related marks…» | «NITRICX™ and related marks…» (forma de la marca solicitada) |
| `components/sections/FormulaSection.tsx` | «NitricX® and the X mark are trademarks…» | «NITRICX™…» (® era incorrecto) |
| `components/pages/investors/InvestorsHero.tsx` | «a trademarked brand» · estadística «USPTO / Registered Trademark» (y ES «marca registrada» / «Marca Registrada») | «a brand with a pending U.S. trademark application» · «USPTO / Trademark Application Pending» (y ES) |
| `components/pages/investors/DifferentiatorSection.tsx` | «USPTO Trademark #99382778» | «USPTO trademark application No. 50255598 (pending)» (y ES) |
| `components/pages/investors/RoadmapSection.tsx` (Fase 1, 2025) | «USPTO trademark filed & registered (№99382778)» | «U.S. trademark application filed with the USPTO» (ver §5) |
| `lib/seo/pages.ts` (meta description de Investors, EN/ES; también Open Graph) | «Trademarked formula…» / «Fórmula registrada…» | «Pending U.S. trademark application…» / «Solicitud de marca en trámite en EE. UU.…» |

Sin cambios, por no contener afirmaciones sobre la marca NITRICX:

- JSON-LD (`lib/seo/jsonld.ts`): Organization/Brand/Product no declaraban estado de marca. No se añadió nada (ni `parentOrganization`, `sameAs` u `offers`).
- Títulos «NitricX™» de `lib/seo/pages.ts`: ™ es correcto para una solicitud pendiente.
- `BRAND.alternateNames`, canonical, hreflang, `sitemap.xml`, `image-sitemap.xml`, `robots.txt`, redirecciones.
- Marcas y patentes de terceros: S7® (VDF FutureCeuticals, patentes 9,615,596 y 10,080,375) y Bluava®.
- Recursos gráficos: ninguna imagen ni texto alternativo menciona el registro.
- No se publica el titular de la solicitud en JSON-LD ni se añade ninguna referencia a Palumbo Corporate Strategies. El test existente que impide esa fuga sigue pasando.

## 4. Eliminación de la afirmación sobre la propiedad intelectual de la fórmula

En Ingredients («Our Guarantee») la tarjeta «Trademarked Formula / Fórmula Registrada» afirmaba además «The formula is protected intellectual property / La fórmula es propiedad intelectual protegida».

- Una marca protege el **nombre**, no la fórmula. El título era incorrecto.
- No existe en el proyecto evidencia de una patente u otra protección de la fórmula NitricX como tal (las patentes citadas son de S7®, ingrediente de un tercero).

Se eliminó esa frase y la tarjeta pasó a «Brand Protection / Protección de Marca» con el estado real de la solicitud. Si existe protección documentada de la fórmula, puede reincorporarse en un ticket aparte con la evidencia correspondiente.

## 5. Referencia histórica conservada

La Fase 1 del Roadmap (Investors, «2025 — Completed») mantiene el hito «U.S. trademark application filed with the USPTO» / «Solicitud de marca presentada ante la USPTO»: según los datos del propietario, en 2025 se presentó una solicitud (99382778, 9 de septiembre de 2025). Se retiraron el número (no verificable, §2.2) y la palabra «registered». El hito no afirma ningún estado actual.

Fuera del código público, `docs/audits/NITRICX_SEO_OPTIMIZATION_REPORT.md` conserva una mención a «License №99382778». Es un informe interno histórico (explica la carga de la fuente cirílica por el carácter «№») y no se publica.

Efecto colateral positivo: el sitio ya no usa el carácter «№», lo que debería evitar la descarga del subconjunto cirílico de Geist (~14 KB) descrita en ese informe.

## 6. Centralización

Nuevo `lib/trademark.ts`, única fuente de verdad, sin dependencias nuevas:

- `TRADEMARK`: `mark`, `symbol` (™), `status` (`pending`), `serialNumber`, `filingDate` (verificada), `owner`, `recordUrl`.
- `TRADEMARK_DISPLAY` («NITRICX™»).
- `trademarkLinkProps`: `href`, `target="_blank"`, `rel="noopener noreferrer"`.
- `trademarkText.en/es`: estado, número, llamada al expediente, textos del footer y frase legal.

Credentials, Footer, Ingredients e Investors leen de ahí; el número solo aparece en ese archivo (y en el test). Cuando se conceda el registro: actualizar `status`, `symbol` (®), añadir el número de registro y ajustar los textos.

Los enlaces incluyen un texto solo para lectores de pantalla («opens in a new tab» / «se abre en una pestaña nueva»).

## 7. Archivos modificados

```
components/layout/Footer.tsx
components/pages/ingredients/TransparencySection.tsx
components/pages/investors/DifferentiatorSection.tsx
components/pages/investors/InvestorsHero.tsx
components/pages/investors/RoadmapSection.tsx
components/sections/CredentialsSection.tsx
components/sections/FormulaSection.tsx
lib/seo/pages.ts
lib/trademark.ts                                    (nuevo)
tests/seo/trademark.spec.ts                         (nuevo)
docs/implementation/TM_001_TRADEMARK_STATUS_REPORT.md (nuevo)
docs/implementation/evidence/TM-001/*.png           (nuevas)
```

No se modificaron `Dockerfile`, `docker-compose*`, `next.config.ts`, `vercel.json`, nginx, `robots.ts`, `sitemap.ts`, `image-sitemap.xml` ni ninguna configuración de AWS, Docker o Vercel.

## 8. Validaciones

### 8.1 Incidente: `node_modules` corrupto en OneDrive

En la carpeta del repositorio (OneDrive), `npx tsc --noEmit` y `npm run lint` fallaron **antes de evaluar el código del proyecto**, por archivos corruptos dentro de `node_modules`:

- `node_modules/next/dist/client/components/error-boundary.d.ts`: `TS1490: File appears to be binary`.
- `node_modules/zod/v4/classic/schemas.cjs`: `SyntaxError: Unexpected token '-'` (contenido alterado).

No guarda relación con TM-001. Probablemente es un efecto de la sincronización de OneDrive. No se tocó ese `node_modules`. **Recomendación:** reinstalar localmente (`npm ci`) o mantener `node_modules` fuera de la sincronización de OneDrive.

### 8.2 Validación desde una copia limpia

Todas las validaciones se ejecutaron en una copia del árbol de trabajo fuera de OneDrive, creada con `git ls-files -co --exclude-standard` (el mismo método que documenta `CLAUDE.md` para `docker build`), con `npm ci` limpio:

| Validación | Resultado |
|---|---|
| `npm run build` | OK (todas las rutas EN/ES prerenderizadas) |
| `npx tsc --noEmit` (tras el build, que genera los tipos `PageProps`/`LayoutProps`) | OK, 0 errores |
| `npm run lint` | OK, 0 errores y 0 advertencias |
| `npm run test:seo` (Playwright: seo + desktop 1440×900 + mobile Pixel 7) | **91 passed**: 88 existentes + 3 nuevos |
| `git diff --check` | Limpio |

Tests nuevos (`tests/seo/trademark.spec.ts`):

1. Ninguna página del sitemap contiene `99382778`, `NitricX®`/`NITRICX®`/`NITRIC X®`, «Registered Trademark», «Trademark Registered», «Marca Registrada», «USPTO-registered», «registered before the United States Patent», «License №» ni «Licencia №». El patrón distingue mayúsculas a propósito, para no penalizar la frase legítima «S7® is a registered trademark of VDF FutureCeuticals».
2. y 3. En `/en` y `/es`, el HTML del servidor contiene «NITRICX™», el estado y el número en cada idioma, y al menos dos enlaces (Credentials y footer) al expediente exacto con `target="_blank"` y `rel="noopener noreferrer"`.

La primera ejecución del test 1 dio un falso positivo con la frase de S7® (el patrón distinguía mayúsculas y minúsculas). Se corrigió el test, no el contenido.

La validación de enlaces queda cubierta por el test existente de enlaces internos y por los tests 2 y 3. El enlace externo a TSDR se verificó manualmente (HTTP 200 y datos de NITRICX).

No se ejecutó la validación con imagen Docker (`BASE_URL=http://127.0.0.1:3101`): el cambio no afecta a la configuración de Docker ni al servidor standalone. Puede ejecutarse antes del despliegue según `docs/audits/DEPLOY_RUNBOOK.md`.

## 9. Evidencia visual

Capturas del build de producción local (`next start`), en `docs/implementation/evidence/TM-001/`:

| Archivo | Contenido |
|---|---|
| `credentials-desktop-en.png` | Credentials, escritorio 1440×900, EN |
| `credentials-desktop-es.png` | Credentials, escritorio, ES (la barra de navegación fija se superpone al título: es un artefacto de la captura, no un defecto de diseño) |
| `uspto-card-mobile-en.png` / `uspto-card-mobile-es.png` | Tarjeta USPTO en móvil (Pixel 7) |
| `footer-desktop-en.png` / `footer-desktop-es.png` | Footer en escritorio |
| `footer-mobile-es.png` | Footer en móvil, ES (texto más largo) |
| `investors-hero-desktop-en.png` | Hero de Investors con «Trademark Application Pending» |

En una primera captura móvil de la sección completa, la tarjeta USPTO no aparecía. Se debía a la animación de entrada `whileInView` (comportamiento existente), que no se dispara si la captura no recorre la página. Recapturada tras desplazarse: la tarjeta se muestra correctamente (opacidad 1).

## 10. Observaciones y limitaciones

- El estado mostrado («pending / en trámite») debe revisarse cuando TSDR cambie: examen, publicación, oposición, registro o rechazo. Basta con actualizar `lib/trademark.ts`.
- La base de la solicitud es *intent to use*: el registro requerirá acreditar uso en comercio. No se menciona en el sitio.
- Se mantiene «Palumbo Arosemena Holdings LLC» como titular, coherente con TSDR (entidad LLC). No se añadió en JSON-LD.
- La tarjeta mantiene el icono de verificación existente (diseño sin cambios). Indica que el expediente existe y está verificado, no que la marca esté registrada.
- Fuera de alcance, sin cambios: Documents & Resources, PDFs, contrato/licencia S7®, nuevas páginas, infraestructura.
