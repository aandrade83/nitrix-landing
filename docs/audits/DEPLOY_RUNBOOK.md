# NitricX: runbook de despliegue manual (AWS EC2 + Docker Compose)

Versión: 2026-12-04 · Release: PR #3 (`feat/seo-optimization` → `main`) · Estado: **preparado, sin ejecutar**

> **Política de despliegue.** Los despliegues son **manuales**: GitHub → `git fetch`/`git pull --ff-only` en el servidor → imagen Docker → Docker Compose. **No** hay GitHub Actions, CI/CD automático, pm2, systemd para Next.js, Kubernetes, ECR ni GHCR, y es una decisión intencionada. El servidor aloja **otros proyectos y contenedores**: ningún comando de este runbook debe afectarlos.

## 0. Infraestructura de producción (verificada en el servidor por el responsable, 2026-12-04)

| Elemento | Valor |
|---|---|
| Servidor | AWS EC2 (usuario `ubuntu`) |
| Directorio de la app | `/opt/nitricx/app` (clon de `https://github.com/aandrade83/nitrix-landing.git`, rama `main`) |
| Commit en producción | `29d318b` (antes de este release) |
| Docker Compose | 2.40.3 · proyecto `app` · servicio `nitricx` |
| Contenedor / imagen | `nitricx-web` / `app-nitricx` · `restart: unless-stopped` · sin volúmenes |
| Puerto | `127.0.0.1:3001` → `3000` en el contenedor (solo accesible en local; lo publica nginx) |
| Proceso | Next.js **standalone** (`node server.js`) como usuario `nextjs` (uid 1001) |
| Proxy y TLS | nginx + Let's Encrypt (certbot). Certificado con SAN `nitricx.com` y `www.nitricx.com`, válido hasta 2027-01-04 |
| Migración | Vercel → AWS el 2026-10-06. Los archivos Docker se crearon en el servidor y se **versionan por primera vez en este release** |

Estado de Git en el servidor antes del release (lo informó el responsable):
```text
 M next.config.ts        ← solo añade output: "standalone"
?? .dockerignore
?? Dockerfile
?? docker-compose.yml
```
El release incorpora esos cuatro archivos al repositorio. `Dockerfile` y `docker-compose.yml` son **idénticos** a los de producción. `.dockerignore` conserva las 9 entradas originales y **añade** exclusiones de documentación, pruebas y temporales. `next.config.ts` combina `output: "standalone"` con la configuración SEO.

**Reglas fijas:**
- No usar `docker compose down`, `docker system prune`, `docker image prune` ni `docker rm` o `rmi` sobre nada que no sea de NitricX.
- No usar `git reset --hard`, `git clean -fd` ni `git stash pop`.
- Todos los comandos de Compose se ejecutan **desde `/opt/nitricx/app`** y nombran el servicio `nitricx`.

---

## A. Preparación (solo lectura)

```bash
ssh ubuntu@<HOST_EC2>
cd /opt/nitricx/app

# Repositorio, rama y commit
git remote -v                       # origin  https://github.com/aandrade83/nitrix-landing.git
git branch --show-current           # main
git rev-parse HEAD                  # 29d318b481cf78128583a8b3ca518075c4801767
git status --porcelain=v1           # exactamente las 4 líneas de §0

# Docker Compose, contenedor e imagen actuales
docker compose version              # v2.40.3
docker compose ls                   # proyecto "app"
docker compose ps nitricx
docker inspect nitricx-web --format 'image_id={{.Image}} config_image={{.Config.Image}} started={{.State.StartedAt}} restart={{.HostConfig.RestartPolicy.Name}}'
docker inspect nitricx-web --format 'project={{index .Config.Labels "com.docker.compose.project"}} service={{index .Config.Labels "com.docker.compose.service"}} dir={{index .Config.Labels "com.docker.compose.project.working_dir"}}'
docker image ls app-nitricx
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}'   # inventario: anotar los OTROS contenedores para comprobar después que siguen igual

# Espacio: la build necesita ~1,5 GB libres (imagen final ~420 MB, más capas intermedias)
df -h / /var/lib/docker
docker system df                    # solo lectura

# Puerto libre para validar la imagen candidata (se usa 3101 si está libre)
ss -ltn '( sport = :3101 )'         # sin resultados = libre
```

Si `git status` muestra algo distinto de las 4 líneas esperadas, o el commit no es `29d318b`, **detenerse** y revisar antes de seguir.

## B. Respaldo (antes de tocar Git)

```bash
cd /opt/nitricx/app
BK=/home/ubuntu/nitricx-backups/release-seo-$(date +%Y%m%d-%H%M)
mkdir -p "$BK"

# 1. Los cuatro archivos locales y el diff de next.config.ts
cp -a next.config.ts Dockerfile docker-compose.yml .dockerignore "$BK"/
git diff -- next.config.ts > "$BK/next.config.ts.local.diff"
( cd "$BK" && sha256sum next.config.ts Dockerfile docker-compose.yml .dockerignore > SHA256SUMS )

# 2. Commit de producción
git rev-parse HEAD > "$BK/prod-commit.txt"

# 3. Imagen exacta del contenedor en ejecución y tag de respaldo
docker inspect nitricx-web --format '{{.Image}}' > "$BK/prod-image-id.txt"
docker inspect nitricx-web > "$BK/nitricx-web.inspect.json"
ROLLBACK_TAG=app-nitricx:rollback-29d318b-$(date +%Y%m%d)
docker image tag "$(cat "$BK/prod-image-id.txt")" "$ROLLBACK_TAG"
echo "$ROLLBACK_TAG" > "$BK/rollback-tag.txt"

# 4. Comprobar los respaldos
ls -la "$BK"
( cd "$BK" && sha256sum -c SHA256SUMS )
docker image ls app-nitricx        # debe aparecer el tag rollback-… con el mismo IMAGE ID que el contenedor
```

`$BK` queda fuera del árbol de trabajo. **No continuar** si `sha256sum -c` no da `OK` en los cuatro archivos o si el tag de respaldo no aparece.

## C. Reconciliación del árbol de trabajo (después de aprobar y fusionar el PR #3)

El contenedor en ejecución **no** depende de estos archivos: la imagen ya está construida. Reconciliar el árbol no interrumpe el servicio.

```bash
cd /opt/nitricx/app
BK=$(ls -d /home/ubuntu/nitricx-backups/release-seo-* | tail -1); echo "$BK"

# 1. Confirmar que no hay otros cambios locales (además de los 4 conocidos)
git status --porcelain=v1 | grep -vxF -e ' M next.config.ts' -e '?? .dockerignore' -e '?? Dockerfile' -e '?? docker-compose.yml' \
  && { echo "HAY OTROS CAMBIOS: detenerse"; } || echo "OK: solo los 4 archivos conocidos"

# 2–3. Comprobar que los respaldos existen y son íntegros
( cd "$BK" && sha256sum -c SHA256SUMS )

# 4. Restaurar SOLO next.config.ts a la versión del commit actual (29d318b)
git restore --source=HEAD --worktree -- next.config.ts

# 5. Retirar temporalmente SOLO los 3 archivos Docker no versionados (se mueven al respaldo, no se borran)
mkdir -p "$BK/worktree-moved"
mv Dockerfile docker-compose.yml .dockerignore "$BK/worktree-moved/"
git status --porcelain=v1          # debe quedar vacío

# 6. Actualizar main (solo avance rápido; si falla, NO forzar: ver "Si algo falla")
git fetch origin
git pull --ff-only origin main
git rev-parse HEAD                 # = commit de merge del PR #3

# 7. Los cuatro archivos vienen ahora de GitHub
git ls-files --error-unmatch next.config.ts Dockerfile docker-compose.yml .dockerignore

# 8. output: standalone presente, y Docker idéntico al de producción
grep -n 'output: "standalone"' next.config.ts
diff -u "$BK/Dockerfile" Dockerfile && echo "Dockerfile idéntico"
diff -u "$BK/docker-compose.yml" docker-compose.yml && echo "docker-compose.yml idéntico"
diff -u "$BK/.dockerignore" .dockerignore     # solo líneas añadidas (+); las 9 originales se mantienen

# 9. Árbol limpio
git status --porcelain=v1          # vacío
docker compose config --services   # nitricx
docker compose config --images     # app-nitricx
```

**Si algo falla en C** (por ejemplo, `git pull --ff-only` no puede avanzar), se vuelve al estado anterior sin pérdida:
```bash
cd /opt/nitricx/app
cp -a "$BK/worktree-moved/Dockerfile" "$BK/worktree-moved/docker-compose.yml" "$BK/worktree-moved/.dockerignore" .
cp -a "$BK/next.config.ts" next.config.ts
git status --porcelain=v1          # vuelven las 4 líneas originales; producción no se tocó
```

## D. Construcción y validación de la imagen candidata (sin tocar el contenedor actual)

La imagen se construye con el **mismo Dockerfile y los mismos argumentos** que el servicio de Compose, pero con un tag propio. `nitricx-web` sigue sirviendo tráfico durante todo el paso.

```bash
cd /opt/nitricx/app
SHA=$(git rev-parse --short HEAD)
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://www.nitricx.com -t app-nitricx:candidate-$SHA .   # ~2 min en local
docker image ls app-nitricx

# Contenedor temporal: otro nombre, otro puerto y solo en 127.0.0.1. --rm lo elimina al pararlo
docker run -d --rm --name nitricx-web-candidate -p 127.0.0.1:3101:3000 \
  -e NODE_ENV=production -e PORT=3000 -e HOSTNAME=0.0.0.0 app-nitricx:candidate-$SHA
sleep 3; docker logs nitricx-web-candidate        # "✓ Ready"
docker exec nitricx-web-candidate id               # uid=1001(nextjs): no es root

# Comprobaciones rápidas
C=http://127.0.0.1:3101
curl -s -o /dev/null -w "%{http_code} /en\n" $C/en                                   # 200
curl -s -o /dev/null -w "%{http_code} /es\n" $C/es                                   # 200
curl -s $C/sitemap.xml | grep -c "<loc>"                                             # 14
curl -s $C/image-sitemap.xml | grep -o "<image:loc>[^<]*" | sort -u | wc -l           # 14
curl -s $C/robots.txt
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" -H "Accept: image/webp" "$C/_next/image?url=%2Fimages%2Fperformance%2Fnitricx-endurance-cyclist-mountain-road.jpg&w=1080&q=75"   # 200 image/webp (sharp)
curl -sI $C/images/ceo.png | grep -iE "^HTTP|^location"                             # 308 → /images/about/…
curl -sI $C/services | head -1                                                       # 410
curl -sI -H "Host: nitricx.com" $C/en/about | grep -iE "^HTTP|^location"            # 308 → https://www.nitricx.com/en/about
curl -s -o /dev/null -w "%{http_code} favicon\n" $C/favicon.ico                      # 200
```

**Suite completa contra la candidata** (88 pruebas), desde un equipo con el repositorio y mediante un túnel SSH. No expone ningún puerto:
```bash
# Terminal 1 (equipo local)
ssh -N -L 3101:127.0.0.1:3101 ubuntu@<HOST_EC2>
# Terminal 2 (equipo local, en el repositorio con la rama fusionada)
BASE_URL=http://127.0.0.1:3101 npm run test:seo          # esperado: 88 passed
```
Así se validó localmente este release: imagen construida con este Dockerfile, contenedor en `127.0.0.1:3101` y **88/88** (informe §18).

```bash
docker stop nitricx-web-candidate     # --rm lo elimina; la imagen candidate-$SHA se conserva
```

No activar la candidata si falla alguna comprobación.

## E. Activación del release

Solo se recrea el servicio `nitricx`. Compose usa la imagen **`app-nitricx:latest`** (proyecto `app` + servicio `nitricx`). Se le asigna la candidata ya validada y se recrea **sin construir**:

```bash
cd /opt/nitricx/app
SHA=$(git rev-parse --short HEAD)
docker image tag app-nitricx:candidate-$SHA app-nitricx:latest
docker compose up -d --no-build --no-deps --force-recreate nitricx
docker compose ps nitricx                                  # running, 127.0.0.1:3001->3000/tcp
docker inspect nitricx-web --format '{{.Image}}'           # = ID de app-nitricx:candidate-$SHA
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}'   # los OTROS contenedores, igual que en A
```

- El reemplazo produce **unos segundos** de 502 en nginx mientras se recrea el contenedor.
- `--no-build` impide que Compose construya otra imagen. `--no-deps` evita tocar cualquier otro servicio.
- No se usa `docker compose down`.
- La caché de `next/image` vive dentro del contenedor (sin volúmenes) y se regenera tras cada release.

## F. Validación posterior

En el servidor:
```bash
docker compose ps nitricx
docker logs --since 10m nitricx-web     # "✓ Ready". Las líneas "NoFallbackError" ante URLs inexistentes son conocidas y no bloqueantes (404 correcto)
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3001/en          # 200
curl -s -o /dev/null -w "%{http_code}\n" https://www.nitricx.com/en        # 200 a través de nginx
```

Desde un equipo con el repositorio (solo GET/HEAD contra producción):
```bash
BASE_URL=https://www.nitricx.com npm run test:seo                          # esperado: 88 passed
```

Matriz `curl` pública:
```bash
W=https://www.nitricx.com
for p in /en /es /en/performance /es/performance /en/ingredients /es/ingredients /en/about /es/about /en/blog /es/blog \
         /en/blog/why-s7-works /es/blog/why-s7-works /en/blog/functional-beverage-market /es/blog/functional-beverage-market /en/investors; do
  curl -s -o /dev/null -w "%{http_code} $p\n" "$W$p"; done                                       # todas 200
curl -s $W/sitemap.xml | grep -c "<loc>"                                                           # 14
curl -s $W/image-sitemap.xml | grep -o "<image:loc>[^<]*" | sort -u | wc -l                        # 14
curl -s $W/robots.txt                                                                              # Allow /, 2 sitemaps, sin Host
curl -sI -A "Googlebot-Image/1.0" $W/images/brand/nitricx-logo.png | head -1                      # 200
curl -sI -A "Googlebot-Image/1.0" $W/images/performance/nitricx-endurance-cyclist-mountain-road.jpg | head -1   # 200
curl -sI -A "Googlebot-Image/1.0" $W/images/products/nitricx-grape-12-oz-can.png | head -1         # 200
curl -s -o /dev/null -w "%{http_code} %{content_type}\n" -H "Accept: image/webp" "$W/_next/image?url=%2Fimages%2Fproducts%2Fnitricx-coconut-12-oz-can.png&w=640&q=75"   # 200 image/webp
curl -s $W/favicon.ico | md5sum                                                                    # ≠ c30c7d42707a47a3f4591831641e50dc
curl -sI $W/images/ceo.png | grep -iE "^HTTP|^location"                                            # 308
curl -sI $W/services | head -1                                                                     # 410
curl -sI $W/en/no-existe | head -1                                                                 # 404
curl -sI https://nitricx.com/en/about | grep -iE "^HTTP|^location"                                 # 308 → https://www.nitricx.com/en/about (lo redirige la app)
curl -sI http://nitricx.com/ | grep -iE "^HTTP|^location"                                          # 301 → https://nitricx.com/ (nginx actual: 2 saltos hasta www mientras no se aplique la propuesta de nginx)
curl -s -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" $W/es | grep -c "<h1"   # 1
curl -s $W/en | grep -oE '<link rel="canonical"[^>]*>|<meta property="og:image"[^>]*>'
```

Comprobaciones manuales (mobile y desktop):
- [ ] Home EN y ES: video silenciado con póster; el título aparece enseguida
- [ ] Favicon nuevo (recargar sin caché) e icono al añadir a la pantalla de inicio
- [ ] Performance desktop: foto del ciclista; en mobile no aparece
- [ ] Latas de los cuatro sabores; menú mobile (abrir, Escape y navegar); cambio de idioma
- [ ] Waitlist: «El registro aún no está abierto… no se ha guardado» y **nunca** «Ya estás en la lista»
- [ ] Footer «Contact» abre `mailto:management@nitricx.com` (enviar un correo de prueba)
- [ ] [Prueba de resultados enriquecidos](https://search.google.com/test/rich-results) y [Schema Markup Validator](https://validator.schema.org/) en `/en`, `/es/ingredients` y `/en/blog/why-s7-works`
- [ ] [PageSpeed Insights](https://pagespeed.web.dev/) de `/en`, `/en/ingredients` y `/en/performance`

## G. Rollback

### G.1 Rollback inmediato del contenedor (sin recompilar)

Vuelve a la imagen exacta que corría antes del release, respaldada en B:

```bash
cd /opt/nitricx/app
BK=$(ls -d /home/ubuntu/nitricx-backups/release-seo-* | tail -1)
ROLLBACK_TAG=$(cat "$BK/rollback-tag.txt")                 # app-nitricx:rollback-29d318b-AAAAMMDD
docker image tag "$ROLLBACK_TAG" app-nitricx:latest        # "latest" vuelve a apuntar a la imagen anterior
docker compose up -d --no-build --no-deps --force-recreate nitricx
docker inspect nitricx-web --format '{{.Image}}'           # = contenido de $BK/prod-image-id.txt
curl -s -o /dev/null -w "%{http_code}\n" https://www.nitricx.com/en
```

- `--no-build` garantiza que Compose **no** reconstruye la imagen nueva a partir del código actualizado.
- El tag `latest` apunta explícitamente a la imagen anterior.
- Tarda unos segundos y no depende del árbol de Git.

Si por algún motivo Compose no estuviera disponible, se puede levantar el servicio equivalente a mano con la configuración de `docker-compose.yml`:
`docker rm -f nitricx-web && docker run -d --name nitricx-web --restart unless-stopped -p 127.0.0.1:3001:3000 -e NODE_ENV=production -e PORT=3000 -e HOSTNAME=0.0.0.0 "$ROLLBACK_TAG"`.
Usar solo como último recurso, porque ese contenedor queda fuera de Compose.

### G.2 Restauración del código (distinta del rollback del contenedor)

Tras G.1, producción ya sirve la versión anterior aunque `main` contenga el release. Para alinear también el código:
- **Preferido:** revertir el merge en GitHub (`git revert -m 1 <merge>` mediante un PR), después `git pull --ff-only` en el servidor y seguir el runbook normal (D y E).
- **Emergencia en el servidor** (sin reescribir historia): `git switch --detach <commit-anterior>`. Con eso vuelve `next.config.ts` sin `standalone` y desaparecen los archivos Docker, que no estaban versionados. Hay que restaurarlos desde `$BK/worktree-moved/` y `$BK/next.config.ts` antes de construir nada.

## H. Limpieza (solo imágenes de NitricX, nunca `prune`)

Tras un periodo estable (por ejemplo, 7 días):
```bash
docker image ls app-nitricx
docker image rm app-nitricx:candidate-<SHA>                 # quita solo el tag; la imagen sigue usada como latest
docker image rm app-nitricx:rollback-29d318b-<AAAAMMDD>     # solo cuando ya no haga falta el rollback
```

## I. Vercel (infraestructura anterior)

Hallazgos (2026-12-04):
- El repositorio sigue conectado a Vercel mediante la **GitHub App de Vercel** (no hay webhooks del repositorio). Cada push crea un despliegue: **Preview** en ramas y PRs, y **Production** en `main` (el último, `29d318b`, el 2026-09-24). **Al fusionar el PR #3, Vercel creará otro despliegue de producción.**
- `https://nitrix-landing.vercel.app` responde **200 públicamente** con la versión de `main`. Es una copia del sitio. Su `canonical` apunta a `https://www.nitricx.com`, lo que limita el riesgo de contenido duplicado, pero conviene retirarla. Las demás URLs de Vercel piden inicio de sesión (Vercel Authentication).
- El check «Vercel» de los PRs proviene de esa integración. **No es la validación de producción.**
- Restos en el repositorio: `vercel.json`, la rama remota `deploy/vercel` (histórica: primera versión del sitio, anterior a `main`), la entrada `.vercel` de `.gitignore` y la plantilla de create-next-app del README (ya sustituida por la sección de infraestructura).

Para desconectar **solo este repositorio o proyecto** (no ejecutado; requiere autorización):
1. **Recomendado:** en Vercel → proyecto **`nitrix-landing`** → *Settings* → *Git* → **Disconnect**. Afecta solo a ese proyecto: dejan de crearse despliegues y checks en GitHub. Los despliegues existentes y la cuenta no cambian.
2. Alternativa desde GitHub: *Settings* de la cuenta → *Applications* → *Installed GitHub Apps* → **Vercel** → *Configure* → *Repository access*. Si está en «Only select repositories», quitar únicamente `nitrix-landing`. Si está en «All repositories», **no** usar esta vía: cambiarla obliga a enumerar los demás repositorios y podría afectar a otros proyectos. Usar la opción 1.
3. Después, con autorización:
   - Retirar la copia pública: proteger *Production* con *Deployment Protection* o eliminar el proyecto en Vercel.
   - Comprobar en *Settings → Domains* del proyecto que `nitricx.com` y `www.nitricx.com` no siguen asignados en Vercel (los DNS ya apuntan a AWS).
   - Eliminar `vercel.json` del repositorio.
   - Decidir si se archiva la rama `deploy/vercel`.

No se eliminó ningún proyecto, dominio, rama ni integración. No se instala GitHub Actions como sustitución.

## J. Pendientes no bloqueantes

| Pendiente | Nota |
|---|---|
| Propuesta de nginx (apex → www en un solo salto, también para archivos estáticos) | No autorizada todavía: [`nginx-seo-proposal.conf`](nginx-seo-proposal.conf). Su upstream real es `127.0.0.1:3001` |
| Search Console | No autorizado todavía: [`GOOGLE_SEARCH_CONSOLE_GUIDE.md`](GOOGLE_SEARCH_CONSOLE_GUIDE.md) |
| Desconexión de Vercel | Sección I |
| Logo e iconos desde el vector del diseñador | Reemplazar los archivos en las mismas rutas (informe §17.10) |
| Waitlist con almacenamiento real | Hito propio: [`WAITLIST_AUDIT.md`](WAITLIST_AUDIT.md) |
| LCP de `/es` | Mejora futura |
| `NoFallbackError` en el log | Traza interna de Next.js ante URLs dinámicas inexistentes; la respuesta es un 404 correcto |
| Renovación del certificado (vence el 2027-01-04) | Comprobar el temporizador de certbot (`systemctl list-timers \| grep certbot`) |
