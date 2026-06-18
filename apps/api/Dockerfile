# ---------- build ----------
FROM node:20-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable

# Install deps using the workspace manifests (better layer caching)
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN pnpm install --frozen-lockfile=false

COPY . .
RUN pnpm --filter @app/api prisma:generate \
 && pnpm --filter @app/api build

# Prune to production deps
RUN pnpm --filter @app/api deploy --prod /app

# ---------- runtime ----------
FROM node:20-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
# OpenSSL needed by Prisma engine
RUN apt-get update && apt-get install -y --no-install-recommends openssl curl && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /repo/apps/api/dist ./dist
COPY --from=build /repo/apps/api/prisma ./prisma

RUN addgroup --system app && adduser --system --ingroup app app
USER app

EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD curl -fsS http://localhost:4000/api/v1/health || exit 1

CMD ["node", "dist/main.js"]
