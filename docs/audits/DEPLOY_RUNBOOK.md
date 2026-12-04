# NitricX: runbook de despliegue del release SEO

Release: `feat/seo-optimization` → `main` · Preparado: 2026-12-04 · Estado: **preparado, sin ejecutar**

> **Regla de este runbook:** no supone nada sobre el servidor. El repositorio no documenta cómo se despliega en AWS: no hay workflows de CI/CD, scripts de despliegue ni configuración de pm2 o systemd. `vercel.json` y la rama `deploy/vercel` son restos de un entorno anterior. Por eso el **paso 1 descubre** los datos y el resto de pasos usa los valores obtenidos, marcados así: `<APP_DIR>`.

## 0. Hechos verificados desde fuera (2026-12-04)

| Dato | Valor | Cómo se verificó |
|---|---|---|
| Servidor web | `Server: nginx` delante de Next.js (`X-Powered-By: Next.js`, `x-nextjs-cache`) | `curl -sI https://www.nitricx.com/en` |
| Versión desplegada | `main` @ `29d318b` («changes big»), probablemente | Coincide con el último commit de `main`; **hay que confirmarlo en el servidor** (paso 1) |
| Certificado | Let's Encrypt (`YE1`), SAN `nitricx.com` y `www.nitricx.com`, válido hasta **2027-01-04** | `openssl s_client` |
| HTTP → HTTPS | `http://www` → 301 `https://www`; `http://nitricx.com` → 301 `https://nitricx.com` | `curl -sI` |
| Apex HTTPS | `https://nitricx.com/` → 307 `/en`. **No se redirige a www**. nginx pasa el host a la app | `curl -sI` |
| Node.js | La release requiere **Node ≥ 20.9** (Next.js 16.2.6) | `node_modules/next/package.json` (`engines`) |
| Workflows de CI | No hay (`.github/workflows` no existe) | Repositorio |

**Desconocido hasta el paso 1:** host o instancia, usuario SSH, directorio de la app, gestor del proceso (pm2, systemd u otro), puerto, versión de Node, si nginx cachea (`proxy_cache`) y cómo se renueva el certificado.

## 1. Descubrimiento en el servidor (solo lectura)

```bash
ssh <USUARIO>@<HOST>

# nginx: versión, configuración efectiva, upstream de la app y caché
nginx -v
sudo nginx -T > ~/nginx-T-$(date +%F).txt
grep -nE "server_name|listen|proxy_pass|proxy_cache|ssl_certificate|root " ~/nginx-T-$(date +%F).txt

# Proceso que escucha en el puerto del upstream (el de proxy_pass)
sudo ss -ltnp | grep -E "node|next"
#   → anotar <PORT> y <PID>
ps -o pid,user,etime,cmd -p <PID>
sudo readlink /proc/<PID>/cwd                                   # → <APP_DIR>
sudo tr '\0' '\n' < /proc/<PID>/environ | grep -E "^(PORT|NODE_ENV|HOSTNAME)="

# Gestor del proceso (solo uno debería responder)
pm2 ls 2>/dev/null                                             # → <PM2_NAME>
systemctl list-units --type=service --all | grep -iE "next|node|nitric"   # → <UNIT>
sudo ps -o ppid= -p <PID> | xargs ps -o pid,cmd -p             # padre del proceso

# Versión desplegada y estado del repositorio en el servidor
cd <APP_DIR>
git rev-parse HEAD; git branch --show-current; git status --short; git remote -v
cat .next/BUILD_ID; node -v; npm -v
ls -la .env* 2>/dev/null                                       # solo listar; no mostrar contenido

# Certificado y renovación
sudo certbot certificates
systemctl list-timers | grep -i certbot
```

Rellenar antes de seguir:

| Dato | Valor |
|---|---|
| `<APP_DIR>` | |
| Usuario que ejecuta la app | |
| Commit desplegado (`git rev-parse HEAD`) | (esperado `29d318b…`) |
| `<PORT>` | |
| Gestor (`pm2 <PM2_NAME>` / `systemd <UNIT>` / otro) | |
| Node (`node -v`, debe ser ≥ 20.9) | |
| ¿nginx usa `proxy_cache`? | |
| `git status` limpio en el servidor | sí / no (si no, **parar**: hay cambios locales en producción) |

## 2. Respaldo

```bash
cd <APP_DIR>
git rev-parse HEAD | tee ~/nitricx-prev-commit.txt
tar czf ~/nitricx-dotnext-$(date +%F-%H%M).tgz .next
sudo tar czf ~/nginx-backup-$(date +%F-%H%M).tgz /etc/nginx    # no se modifica en este release, pero conviene tenerlo
ls -lh ~/nitricx-dotnext-*.tgz ~/nginx-backup-*.tgz
```

## 3. Despliegue (solo después del merge del PR en `main`)

```bash
cd <APP_DIR>
git fetch origin
git checkout main
git pull --ff-only origin main
git rev-parse HEAD                    # debe ser el commit de merge del PR

npm ci                                # instala exactamente package-lock.json (incluye las devDependencies necesarias para compilar)
npm run build                         # ~10 s en local; anotar la duración en el servidor

# Reiniciar con el mecanismo identificado en el paso 1 (solo uno):
pm2 restart <PM2_NAME> --update-env   # si es pm2
sudo systemctl restart <UNIT>         # si es systemd
```

Notas:
- `npm run build` reescribe `.next` mientras la versión anterior sigue corriendo. Hay que reiniciar **en cuanto termine el build** para que la ventana con archivos mezclados sea mínima.
- **No** definir `NEXT_PUBLIC_WAITLIST_ENDPOINT`. Así la waitlist sigue deshabilitada de forma honesta, que es lo aprobado.
- Si el paso 1 mostró `proxy_cache` en nginx, hay que vaciar esa caché después del reinicio. Las páginas prerenderizadas se envían con `Cache-Control: s-maxage=31536000`.
- No se modifican nginx, DNS ni certificados en este release.

## 4. Verificación posterior

### 4.1 Automática, desde un equipo con el repositorio (solo GET y HEAD)

```bash
BASE_URL=https://www.nitricx.com npm run test:seo -- --project=seo                     # esperado: 42 passed
BASE_URL=https://www.nitricx.com npm run test:seo -- --project=desktop --project=mobile # esperado: 46 passed
```
PowerShell: `$env:BASE_URL="https://www.nitricx.com"; npm run test:seo -- --project=seo`

### 4.2 Matriz `curl`

```bash
W=https://www.nitricx.com
for p in /en /es /en/performance /es/performance /en/ingredients /es/ingredients /en/about /es/about /en/blog /es/blog \
         /en/blog/why-s7-works /es/blog/why-s7-works /en/blog/functional-beverage-market /es/blog/functional-beverage-market /en/investors; do
  curl -s -o /dev/null -w "%{http_code} $p\n" "$W$p"; done                                # todas 200
curl -s $W/sitemap.xml | grep -c "<loc>"                                                    # 14
curl -s $W/image-sitemap.xml | grep -o "<image:loc>[^<]*" | sort -u | wc -l                 # 14
curl -s $W/robots.txt                                                                       # Allow /, 2 sitemaps, sin Host
curl -sI -A "Googlebot-Image/1.0" $W/images/brand/nitricx-logo.png | head -1               # 200
curl -sI -A "Googlebot-Image/1.0" $W/images/performance/nitricx-endurance-cyclist-mountain-road.jpg | head -1   # 200
curl -sI -A "Googlebot-Image/1.0" $W/images/products/nitricx-grape-12-oz-can.png | head -1  # 200
curl -s $W/favicon.ico | md5sum                                                             # distinto de c30c7d42707a47a3f4591831641e50dc
curl -sI $W/images/ceo.png | grep -iE "^HTTP|^location"                                     # 308 → /images/about/giovanni-carlo-palumbo-founder-nitricx.png
curl -sI $W/services | head -1                                                              # 410
curl -s  $W/services | grep -o '<meta name="robots"[^>]*>'                                  # noindex
curl -sI $W/en/no-existe | head -1                                                          # 404
curl -sI https://nitricx.com/en/about | grep -iE "^HTTP|^location"                          # 308 → https://www.nitricx.com/en/about (lo redirige la app)
curl -sI http://nitricx.com/ | grep -iE "^HTTP|^location"                                   # 301 → https://nitricx.com/ (nginx actual; 2 saltos hasta www hasta aplicar la propuesta de nginx)
curl -s -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" $W/es | grep -c '<h1'   # 1 (HTML completo para Googlebot)
curl -s $W/en | grep -oE '<link rel="(canonical|alternate)"[^>]*>|<meta property="og:(image|url)"[^>]*>'
curl -s $W/en | grep -o '"logo":{[^}]*}'                                                    # ImageObject con /images/brand/nitricx-logo.png
```

### 4.3 Manual, en el navegador (mobile y desktop)

- [ ] Home EN y ES: el video se reproduce silenciado, con póster; el título aparece enseguida
- [ ] Favicon nuevo en la pestaña (recargar sin caché) y icono al añadir a la pantalla de inicio (iOS/Android)
- [ ] Performance desktop: foto del ciclista integrada en el hero; en mobile no aparece
- [ ] Latas de los cuatro sabores (Home e Ingredients)
- [ ] Menú mobile: abrir, cerrar con Escape y navegar; cambio de idioma a la página equivalente
- [ ] Waitlist: al enviar aparece «El registro aún no está abierto… no se ha guardado» y **nunca** «Ya estás en la lista»
- [ ] Footer «Contact» abre el cliente de correo con `management@nitricx.com` (enviar un correo de prueba)
- [ ] [Prueba de resultados enriquecidos](https://search.google.com/test/rich-results) y [Schema Markup Validator](https://validator.schema.org/) sobre `/en`, `/es/ingredients` y `/en/blog/why-s7-works`
- [ ] [PageSpeed Insights](https://pagespeed.web.dev/) mobile y desktop de `/en`, `/en/ingredients` y `/en/performance`: anotar los valores

## 5. Rollback

No es instantáneo: hay que restaurar el build o recompilar.

**Rápido** (restaurar el `.next` respaldado, sin recompilar):
```bash
cd <APP_DIR>
git checkout $(cat ~/nitricx-prev-commit.txt)          # código coherente con el .next anterior
rm -rf .next && tar xzf ~/nitricx-dotnext-<FECHA>.tgz
npm ci                                                 # el package-lock anterior no incluye @playwright/test; reinstala las dependencias previas
pm2 restart <PM2_NAME>   # o: sudo systemctl restart <UNIT>
```

**Completo** (si el respaldo no sirve):
```bash
cd <APP_DIR>
git checkout $(cat ~/nitricx-prev-commit.txt) && npm ci && npm run build
pm2 restart <PM2_NAME>   # o: sudo systemctl restart <UNIT>
```

Después del rollback:
- Para volver a dejar `main` en el estado anterior, revertir el merge en GitHub (`git revert -m 1 <merge>`) en lugar de reescribir el historial.
- El video original con audio está respaldado fuera del repositorio (`NITRICX/source/backup/video.original-with-audio.mp4`). No hace falta para el rollback, porque el commit anterior contiene su versión.

## 6. Pendientes no bloqueantes (aprobados el 2026-12-04)

| Pendiente | Nota |
|---|---|
| Propuesta de nginx (apex → www en un solo salto, también para archivos estáticos) | No autorizada todavía. Ver [`nginx-seo-proposal.conf`](nginx-seo-proposal.conf). Mientras tanto, la app redirige el apex HTTPS para las páginas |
| Search Console | No autorizado todavía. Ver [`GOOGLE_SEARCH_CONSOLE_GUIDE.md`](GOOGLE_SEARCH_CONSOLE_GUIDE.md) |
| Logo e iconos desde el vector del diseñador | Reemplazar los archivos en las mismas rutas (informe §17.10) |
| Waitlist con almacenamiento real | Hito propio, ver [`WAITLIST_AUDIT.md`](WAITLIST_AUDIT.md) |
| LCP de `/es` (el párrafo del hero mantiene su retardo de 0,8 s) | Mejora futura |
| `NoFallbackError` en el log de `next start` ante URLs dinámicas inexistentes | Traza interna de Next.js. La respuesta es un 404 correcto |
| Renovación del certificado (vence el 2027-01-04) | Comprobar en el paso 1 que el temporizador de certbot existe; Let's Encrypt renueva unos 30 días antes |
