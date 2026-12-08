# NitricX — Guía de Google Search Console después del despliegue

> Para ejecutar **después** de desplegar la rama `feat/seo-optimization` y de aplicar la propuesta de nginx, si se aprueba.
> Todavía no se ha ejecutado ninguno de estos pasos: requieren acceso a la cuenta de Google del propietario del dominio.
> Referencias: [Search Console Help](https://support.google.com/webmasters) · [Google Search Central](https://developers.google.com/search/docs)
> Revisada el 2026-12-04 contra la documentación oficial vigente; las citas se indican en cada sección.

**Cómo leer esta guía:** las cifras de los apartados 2, 3 y 11 son **objetivos de seguimiento**, no resultados garantizados. Google decide qué indexa, cuándo lo hace y cómo muestra los resultados. Ninguna acción de esta guía obliga a Google a indexar o a retirar una URL en un plazo concreto.

## 0. Comprobaciones previas (5 min, sin Search Console)

Las comprobaciones de rastreo del repositorio se pueden lanzar contra producción. Solo hacen peticiones GET y HEAD (ver `tests/README.md`):

```bash
BASE_URL=https://www.nitricx.com npm run test:seo -- --project=seo
```

O bien, manualmente:

```bash
curl -sI https://www.nitricx.com/robots.txt        | head -1   # HTTP/1.1 200
curl -sI https://www.nitricx.com/sitemap.xml       | head -1   # HTTP/1.1 200
curl -sI https://www.nitricx.com/image-sitemap.xml | head -1   # HTTP/1.1 200
curl -sI https://www.nitricx.com/og-image.jpg      | head -1   # HTTP/1.1 200
curl -sI https://www.nitricx.com/services          | head -1   # HTTP/1.1 410
curl -sI https://www.nitricx.com/service-page/strategy-consulting | head -1   # 410
curl -sI https://www.nitricx.com/images/black.png  | grep -i location  # → /images/products/nitricx-black-cherry-12-oz-can.png
curl -sI https://nitricx.com/en | grep -iE "^HTTP|location"          # 308 (o 301 con nginx) → https://www.nitricx.com/en
```

Validar los datos estructurados de al menos `/en`, `/es/ingredients` y un artículo en dos herramientas: la [Prueba de resultados enriquecidos](https://search.google.com/test/rich-results), que muestra lo que Google puede usar, y el [Schema Markup Validator](https://validator.schema.org/), que comprueba la sintaxis de schema.org.

## 1. Verificar la propiedad del dominio

1. Search Console → *Añadir propiedad* → **Dominio** → `nitricx.com`. Este tipo de propiedad cubre http y https, con y sin www.
2. Google pedirá un registro **TXT** en el DNS. **Esto es un cambio de DNS y requiere autorización.** El registro TXT no afecta al sitio ni al correo.
3. Opcional: añadir también la propiedad **Prefijo de URL** `https://www.nitricx.com/`, que facilita inspeccionar URLs concretas.
4. Si ya existía una propiedad de la etapa de Wix, **no borrarla**. Su historial sirve para ver cómo desaparecen las URLs antiguas.

## 2. Enviar el sitemap principal

*Indexación → Sitemaps* → `https://www.nitricx.com/sitemap.xml`.
Debe aparecer el estado «Correcto» con **14 URLs descubiertas** (7 páginas × 2 idiomas). `/investors` no aparece, porque es `noindex`.

## 3. Enviar el sitemap de imágenes

Mismo panel → `https://www.nitricx.com/image-sitemap.xml`.
Debe aparecer el estado «Correcto», con 14 páginas y 32 entradas de imagen (14 imágenes únicas).
`robots.txt` ya declara los dos sitemaps. Enviarlos también desde aquí permite ver su estado y los errores de lectura en este panel. No garantiza un rastreo más rápido.

## 4. Inspeccionar las páginas principales

*Inspección de URLs* → **Probar URL publicada** para cada una:

| Prioridad | URL |
|---|---|
| 1 | `https://www.nitricx.com/en` · `https://www.nitricx.com/es` |
| 2 | `/en/ingredients` · `/es/ingredients` (latas y sabores) |
| 3 | `/en/performance` · `/es/performance` |
| 4 | `/en/about` · `/es/about` · `/en/blog` · `/es/blog` |
| 5 | los 4 artículos del blog |

En cada una, comprobar:
- **La canónica declarada por el usuario coincide con la canónica seleccionada por Google**: la propia URL, con `https://www.`.
- *Ver página rastreada → captura*: las latas se ven y no aparece una página en blanco.
- *Mejoras*: las rutas de exploración (breadcrumbs) son válidas. Los elementos Product no serán aptos para resultados enriquecidos (ver §10).

## 5. Solicitar la indexación de las páginas prioritarias

Desde la misma inspección → **Solicitar indexación**, en el orden de la tabla anterior.

- Google aplica un **límite diario** de solicitudes por propiedad, pero no publica una cifra fija. La ayuda solo dice: *«There is a daily limit to how many index requests you can submit»* ([URL Inspection tool](https://support.google.com/webmasters/answer/9012289)). Si aparece el aviso de cuota, se continúa al día siguiente.
- Solicitar la indexación pide un rastreo. No garantiza que la URL se indexe ni en qué plazo. Repetir la solicitud de la misma URL no la acelera.

## 6. Revisar las páginas indexadas y excluidas

*Indexación → Páginas*. Estados esperados en las semanas siguientes:

| Estado | URLs | ¿Es un problema? |
|---|---|---|
| Indexada | las 14 del sitemap | Es el objetivo |
| Excluida por la etiqueta «noindex» | `/en/investors`, `/es/investors` | No, es intencional |
| Página con redirección | `/`, `/about`, `/blog`, `http://…`, `nitricx.com/…`, imágenes renombradas | No |
| No se ha encontrado (404) / Error 410 | URLs de Wix | No: así es como Google las retira |
| Rastreada, sin indexar | — | Revisar si aparece alguna URL del sitemap |

**404 y 410:** las dos son respuestas válidas para que Google retire una URL que ya no existe. Según la documentación, *«All 4xx errors, except 429, are treated the same»* y *«URLs that are already indexed and return a 4xx status code are removed from the index»* ([HTTP status codes](https://developers.google.com/search/docs/crawling-indexing/http-network-errors)). El sitio usa **410** porque comunica que la retirada es intencional y permanente. **No hay garantía de que el 410 acelere la retirada** respecto a un 404: Google las retira cuando vuelve a rastrearlas.

## 7. Revisar las URLs antiguas de Wix

1. En *Páginas*, filtrar por «No se ha encontrado» o «Error 410». Comprobar que aparecen `/services`, `/projects`, `/home`, `/service-page/*`, `/profile/*`, `/tools-and-tips`, `/privacy-policie` y `/s-projects-basic`.
2. Inspeccionar `https://www.nitricx.com/services`. Debe indicar «URL no disponible para Google» por un error **410**.
3. **No** bloquear esas rutas en robots.txt ni redirigirlas a la Home: Google tiene que poder rastrearlas para ver el 410.
4. Si en Google aparece alguna URL antigua que no está en la lista del informe, añadirla a `lib/seo/legacy.ts` y volver a desplegar.

## 8. Eliminaciones temporales (cuando hay un problema de identidad de marca)

*Indexación → Eliminaciones → Nueva solicitud* → «Eliminar solo esta URL» o «Eliminar todas las URLs con este prefijo».

- **No hace falta esperar** para usarla. Si un resultado de Palumbo Corporate Strategies con el dominio de NitricX confunde a quien busca la marca, se puede solicitar en cuanto la URL ya devuelve 410, es decir, después del despliegue. El único requisito es que la URL pertenezca a una propiedad verificada ([Removals tool](https://support.google.com/webmasters/answer/9689846)).
- La eliminación temporal oculta el resultado durante **unos 6 meses** y borra el fragmento. No impide que Google siga rastreando la URL. Lo que la retira de forma permanente es la respuesta 410 (o 404).
- Para quitar un fragmento o una caché antigua de una URL que ya devuelve 410, también está la herramienta pública [Eliminar contenido obsoleto](https://search.google.com/search-console/remove-outdated-content).
- **No** usar eliminaciones con las URLs nuevas de NitricX.

## 9. Rendimiento en la búsqueda web y en Google Imágenes

*Rendimiento → Resultados de búsqueda*:

- Tipo de búsqueda **Web**: consultas «nitricx», «nitric x» y «nitricx drink», además de las palabras clave del informe.
- Tipo de búsqueda **Imagen**: el informe agrupa los datos por la **URL de la página de destino** en la que aparece la imagen, no por la URL del archivo de imagen. Por eso no se filtra por `/images/products/*`. Hay que:
  1. Cambiar *Tipo de búsqueda* a **Imagen**.
  2. Pestaña **Páginas**: anotar impresiones y clics de `/en` y `/es` (Home), `/en/ingredients` y `/es/ingredients`, y `/en/performance` y `/es/performance`, que son las páginas que muestran las latas.
  3. Pestaña **Consultas**: ver qué búsquedas generan esas impresiones («nitricx», «nitricx can», sabores, etc.).
- **Complementar con búsquedas manuales** en Google Imágenes, en una ventana de incógnito y con la región configurada en EE. UU. y en un país hispanohablante: «NitricX», «NitricX drink», «NitricX black cherry», «NitricX grape», «NitricX coconut», «NitricX blue raspberry», «NitricX S7». Registrar si aparecen las latas oficiales y en qué posición aproximada. Esto detecta lo que el informe no muestra cuando hay pocas impresiones.
- Comparar los países y el idioma de la página (`/en` frente a `/es`).

## 10. Core Web Vitals y mejoras

- *Experiencia → Core Web Vitals*: con poco tráfico, lo más probable es que indique «No hay suficientes datos». Es normal: los datos de campo (CrUX) requieren un volumen mínimo de visitas reales desde Chrome.
- *Mejoras → Fragmentos de producto*: los elementos Product **no serán aptos** para resultados enriquecidos. Google exige uno de estos tres: `offers`, `review` o `aggregateRating` (*«Product snippets require either review or aggregateRating or offers»*, [Product snippet](https://developers.google.com/search/docs/appearance/structured-data/product-snippet)). **Es intencional**: no se publicaron precios ni valoraciones, e inventarlos infringe las directrices de Google. Ver la decisión pendiente sobre Product en el informe (§17).
- *Mejoras → Rutas de exploración*: deben aparecer como válidas.

## 11. Métricas de seguimiento

Registrar estos valores en una hoja de cálculo en cada fecha (día 0 = día del despliegue). Los valores de la tabla son **objetivos orientativos** para detectar a tiempo si algo no funciona. **No son resultados garantizados**: el ritmo de indexación y el posicionamiento dependen de Google, de la competencia en cada consulta y de la autoridad del dominio.

| Métrica | Dónde | D+7 | D+14 | D+30 | D+60 | D+90 |
|---|---|---|---|---|---|---|
| URLs del sitemap indexadas (de 14) | Páginas | ≥ 4 | ≥ 8 | ≥ 12 | 14 | 14 |
| URLs de Wix aún indexadas | `site:nitricx.com` en Google + Páginas | en descenso | en descenso | ≤ 3 | 0 | 0 |
| Impresiones en Google Imágenes de Home, Ingredients y Performance | Rendimiento → Imagen → Páginas | registrar | > 0 | ↑ | ↑ | ↑ |
| Latas oficiales visibles en búsquedas manuales de Google Imágenes (de 7 consultas, §9) | Google Imágenes | registrar | registrar | ≥ 3 | ≥ 5 | ≥ 5 |
| Impresiones de la marca («nitricx») | Rendimiento → Web | registrar | ↑ | ↑ | ↑ | ↑ |
| CTR y posición media de la marca | Rendimiento → Web | registrar | — | posición ≤ 3 | posición 1 | posición 1 |
| Errores de rastreo inesperados (5xx/404 de URLs nuevas) | Páginas / Estadísticas de rastreo | 0 | 0 | 0 | 0 | 0 |
| Logo de NitricX en los resultados | búsqueda «NitricX» | — | — | revisar | revisar | revisar |

Si en D+30 ni siquiera la Home está indexada, revisar la inspección de URL y la sección «Riesgos» del informe. El logo solo puede aparecer después de que se apruebe e incorpore `Organization.logo` (ver el informe, §17).

## 12. Google Business Profile: elegibilidad

**Por ahora, NitricX no parece cumplir los requisitos.** Las directrices vigentes exigen que la empresa tenga **contacto presencial con clientes durante su horario publicado**: un local que los clientes puedan visitar, o un servicio que se desplaza a donde están los clientes. Además, se citan como no aptas *«Brands, organizations, artists, and other online-only businesses»* ([Business eligibility and ownership guidelines](https://support.google.com/business/answer/13763036)). Una oficina virtual (una dirección postal alquilada donde no se opera) tampoco es apta ([Guidelines for representing your business](https://support.google.com/business/answer/3038177)).

Una marca de bebidas en fase de lanzamiento, con lista de espera online y sin punto de venta propio, entra en el caso «marca / online». **No crear el perfil** salvo que el negocio confirme que existe una ubicación con atención presencial en horario publicado. Si no se cumplen los requisitos, el perfil puede ser suspendido. La presencia de marca en los resultados se trabaja con los datos estructurados de Organization, el logo y los perfiles sociales confirmados (§17 del informe).
