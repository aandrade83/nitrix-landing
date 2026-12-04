@AGENTS.md

# Project context for Claude Code

## Production infrastructure (verified 2026-12-04)

- **AWS EC2** (user `ubuntu`), app directory `/opt/nitricx/app` (clone of this repo, branch `main`).
- **Docker Compose**: project `app`, service `nitricx`, container `nitricx-web`, image `app-nitricx`, `restart: unless-stopped`, no volumes.
- Next.js **standalone** (`output: "standalone"` in `next.config.ts`, `node server.js`), non-root user `nextjs`, port `127.0.0.1:3001` → container `3000`.
- **nginx** reverse proxy + **Let's Encrypt** (certbot). Canonical host: `https://www.nitricx.com`.
- The server hosts **other projects and containers**. Only ever touch the `nitricx` service. Never use `docker compose down`, `docker system prune`, `docker image prune`, or remove images or containers that are not NitricX's.
- Vercel is the **previous** host (migrated 2026-10-06). The GitHub integration still runs Preview/Production builds and a "Vercel" PR check. It is **not** production. Disconnecting it is documented, but not authorized yet.

## Deployment policy

- Deployments are **manual**: GitHub → `git pull --ff-only` on the server → candidate image → `docker compose up -d --no-build --no-deps --force-recreate nitricx`.
- **Intentionally, there are no GitHub Actions or CI/CD**, and no pm2, systemd, Kubernetes, ECR or GHCR. Do not add them.
- Exact procedure, backups and rollback (retag the backup image as `app-nitricx:latest`, no rebuild): `docs/audits/DEPLOY_RUNBOOK.md`.
- Never merge, deploy, or change AWS, nginx, DNS, Wix or Google Search Console without explicit authorization.

## Validation

- `npm run build`, `npx tsc --noEmit`, `npm run lint` (0 errors and 0 warnings expected), `npm run test:seo` (88 Playwright tests).
- For a production-equivalent check, build the Docker image and run the suite against a temporary container: `BASE_URL=http://127.0.0.1:3101 npm run test:seo` (see `tests/README.md`).
- On Windows/OneDrive, `docker build` from the repo folder fails with `invalid file request` because of OneDrive reparse points. Build from a copy outside OneDrive made with `git ls-files -co --exclude-standard`.

## Content rules

- Do not change the visual design or animations without approval. Do not invent claims, prices, reviews or social profiles.
- Structured data: keep Product. Do not add `parentOrganization`, `VideoObject`, `offers` or `sameAs` without approval.
