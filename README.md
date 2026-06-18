# Events Platform — for foreigners in Russia

Production-ready platform to **create and find events** across Russia
(networking, language exchange, sports, hiking, food, nightlife, business,
culture, tourism, study). Built as a monorepo with a NestJS API and a Next.js
frontend.

## Stack
- **Frontend:** Next.js (App Router) · React · TypeScript · Tailwind · next-intl (EN/RU, RTL-ready)
- **Backend:** NestJS · TypeScript · Clean Architecture (Domain → Application → Infrastructure → Presentation)
- **Data:** PostgreSQL · Prisma ORM · Redis (cache, rate-limit, WS pub/sub, queues)
- **Storage:** S3-compatible (MinIO now, Cloudflare R2-ready) behind a `StoragePort`
- **Realtime:** Socket.IO chat with JWT handshake
- **Security:** Argon2id, JWT + refresh-rotation, Helmet/HSTS/CSP, rate-limit, brute-force lockout, Turnstile CAPTCHA, ClamAV upload scanning — see [`SECURITY.md`](./SECURITY.md)

## Repository layout
```
apps/
  api/    NestJS API (Prisma schema, modules, tests)
  web/    Next.js frontend (App Router, i18n, design system)
packages/
  shared-types/   DTO/enum contracts shared by web + api
infra/nginx/      Reverse-proxy + TLS config
.github/workflows/  CI + Deploy pipelines
```

## Quick start (local)
```bash
cp .env.example .env
docker compose up -d postgres redis minio minio-init clamav mailhog
pnpm install
pnpm --filter @app/api prisma:generate
pnpm --filter @app/api exec prisma migrate dev
pnpm --filter @app/api db:seed              # cities + admin@events.local / Admin12345!
pnpm --filter @app/api exec psql "$DATABASE_URL" -f apps/api/prisma/sql/constraints.sql
pnpm dev                                     # web :3000, api :4000
```
Or run the whole stack in Docker: `docker compose up -d --build`.

- Web: http://localhost:3000  ·  API: http://localhost:4000/api/v1
- MailHog UI: http://localhost:8025  ·  MinIO console: http://localhost:9001

## Scripts
| Command | Description |
|---|---|
| `pnpm dev` | Run web + api in watch mode |
| `pnpm build` | Build all packages |
| `pnpm lint` / `pnpm typecheck` | Lint / strict type-check |
| `pnpm test` | Unit + integration tests |
| `pnpm --filter @app/api test:e2e` | API end-to-end tests |

## Documentation
- [`SECURITY.md`](./SECURITY.md) — how each security requirement is enforced
- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — production deploy runbook (VPS + Docker, R2 migration)
- `apps/api/prisma/schema.prisma` — full data model (17 tables)

## Privacy model
Events are `PUBLIC` (open join), `REQUEST_ACCESS` (visible, organizer approves),
or `PRIVATE` (invite link only, hidden from search). The **exact address and geo
are revealed only to the organizer and approved participants** — enforced
centrally in `events.access.ts`.
