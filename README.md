# NitricX — sitio web (www.nitricx.com)

Sitio de NitricX en [Next.js](https://nextjs.org) 16 (App Router), bilingüe EN/ES.

## Desarrollo

```bash
npm ci
npm run dev          # http://localhost:3000
npm run build        # build de producción (output: "standalone")
npm run lint
npm run test:seo     # 88 pruebas Playwright: SEO, rastreo y navegación (ver tests/README.md)
```

## Infraestructura y despliegue

| Elemento | Valor |
|---|---|
| Hosting | **AWS EC2** (desde el 2026-10-06; antes Vercel) |
| Ejecución | **Docker Compose**: proyecto `app`, servicio `nitricx`, contenedor `nitricx-web`, imagen `app-nitricx` |
| Imagen | [`Dockerfile`](Dockerfile) multi-etapa `node:24-alpine`. Next.js **standalone** (`node server.js`) como usuario no root `nextjs` |
| Puerto | `127.0.0.1:3001` → `3000` en el contenedor (solo local; no expuesto a Internet) |
| Proxy y TLS | **nginx** delante del contenedor; certificados **Let's Encrypt** (certbot) para `nitricx.com` y `www.nitricx.com` |
| Directorio en el servidor | `/opt/nitricx/app` (clon de este repositorio, rama `main`) |
| Dominio canónico | `https://www.nitricx.com` |

El servidor aloja **otros proyectos y contenedores**: las operaciones de NitricX solo tocan el servicio `nitricx`. Nunca usar `docker compose down` ni `docker system prune`.

### Procedimiento de despliegue (manual)

Los despliegues son **manuales** a propósito. **No hay GitHub Actions ni CI/CD automático**, y tampoco pm2, systemd, ECR ni GHCR. Resumen:

1. Fusionar el PR en `main` en GitHub.
2. En el servidor: respaldar la imagen en ejecución con un tag `app-nitricx:rollback-…`, `git fetch` y `git pull --ff-only origin main`.
3. Construir una **imagen candidata** (`app-nitricx:candidate-<sha>`) sin tocar el contenedor actual, y validarla en `127.0.0.1:3101`.
4. Activarla: `docker image tag app-nitricx:candidate-<sha> app-nitricx:latest` y `docker compose up -d --no-build --no-deps --force-recreate nitricx`.
5. Validar con `BASE_URL=https://www.nitricx.com npm run test:seo` y la matriz de comprobaciones.

**Rollback inmediato**, sin recompilar: volver a etiquetar la imagen de respaldo como `app-nitricx:latest` y repetir el `docker compose up -d --no-build --no-deps --force-recreate nitricx`.

Procedimiento completo, con comandos exactos, respaldos, reconciliación del árbol de trabajo y restauración del código: **[`docs/audits/DEPLOY_RUNBOOK.md`](docs/audits/DEPLOY_RUNBOOK.md)**.

### Vercel

Vercel es la infraestructura **anterior**. Siguen en el repositorio `vercel.json`, la rama `deploy/vercel` y la integración de GitHub, que crea despliegues *Preview/Production* y el check «Vercel» de los PRs. Ese check **no** valida producción. La desconexión está documentada en el runbook (sección I), pendiente de autorización.

## Documentación

- [`docs/audits/NITRICX_SEO_OPTIMIZATION_REPORT.md`](docs/audits/NITRICX_SEO_OPTIMIZATION_REPORT.md): informe SEO y del release
- [`docs/audits/DEPLOY_RUNBOOK.md`](docs/audits/DEPLOY_RUNBOOK.md): despliegue y rollback
- [`docs/audits/GOOGLE_SEARCH_CONSOLE_GUIDE.md`](docs/audits/GOOGLE_SEARCH_CONSOLE_GUIDE.md): Search Console
- [`docs/audits/nginx-seo-proposal.conf`](docs/audits/nginx-seo-proposal.conf): propuesta de nginx (apex → www), no aplicada
- [`docs/audits/WAITLIST_AUDIT.md`](docs/audits/WAITLIST_AUDIT.md): waitlist (deshabilitada hasta tener almacenamiento real)
- [`tests/README.md`](tests/README.md): pruebas automatizadas
