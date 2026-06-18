# Production deployment (VPS + Docker)

Cloud-agnostic by design: runs on a single VPS now, migratable to managed
services / cloud later by swapping env vars (e.g. MinIO → Cloudflare R2).

## 1. Provision the server
- Ubuntu 22.04+ VPS, 2 vCPU / 4 GB RAM minimum (ClamAV is memory-hungry).
- Install Docker Engine + Compose plugin.
- Point your domain's A record at the server. Open ports 80 and 443 only.

## 2. Get the code & secrets
```bash
sudo mkdir -p /opt/events-platform && cd /opt/events-platform
git clone <your-repo> .
cp .env.example .env
```
Edit `.env` for production:
- Strong, unique `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (≥32 chars).
- `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_DOMAIN=yourdomain.com`.
- `WEB_URL` / `API_URL` / `CORS_ORIGINS` set to your HTTPS domain.
- Real `SMTP_*`, `TURNSTILE_*` (set `TURNSTILE_ENABLED=true`), `SENTRY_DSN`.
- Storage: keep MinIO, or switch `S3_*` to Cloudflare R2 (set `S3_ENDPOINT`,
  keys, `S3_FORCE_PATH_STYLE=false`, `S3_PUBLIC_URL` to your R2 public domain).

## 3. TLS certificates
```bash
sudo apt install certbot
sudo certbot certonly --standalone -d yourdomain.com
mkdir -p infra/nginx/certs
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem infra/nginx/certs/
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem  infra/nginx/certs/
```
Update `server_name` in `infra/nginx/nginx.conf`. Add a cron job to renew certs
and reload nginx (`docker compose exec nginx nginx -s reload`).

## 4. First boot
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml build
# DB schema + custom constraints
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm api npx prisma migrate deploy
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm api npx prisma db seed
docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm \
  -e PGPASSWORD=$POSTGRES_PASSWORD api \
  psql "$DATABASE_URL" -f prisma/sql/constraints.sql
# Start everything
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## 5. Verify
- `https://yourdomain.com/api/v1/health/ready` → `{ status: "ok", checks: { db: true, redis: true } }`
- Frontend loads at `https://yourdomain.com/en`.
- Register a user; confirm the email arrives (or check provider logs).

## 6. CI/CD (automated)
`.github/workflows/ci.yml` lints, type-checks, tests, and pushes images to GHCR
on `main`. `deploy.yml` SSHes into the VPS, pulls images, runs migrations, and
recreates the stack. Configure repo secrets:
`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`.

## 7. Operations
- **Backups:** nightly `pg_dump` + object-store snapshot. Example cron:
  `0 3 * * * docker compose exec -T postgres pg_dump -U app events | gzip > /backups/events-$(date +\%F).sql.gz`
- **Monitoring:** point Sentry DSN; scrape `/api/v1/health/ready` from your uptime monitor.
- **Logs:** `docker compose logs -f api` (structured JSON in prod).
- **Scaling:** move Postgres/Redis to managed services and run multiple `api`
  replicas behind nginx; the Socket.IO Redis adapter keeps chat consistent.
```
