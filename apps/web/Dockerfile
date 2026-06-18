# ---------- build ----------
FROM node:20-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN pnpm install --frozen-lockfile=false

COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter @app/web build

# ---------- runtime ----------
FROM node:20-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
RUN corepack enable

COPY --from=build /repo/apps/web/.next ./apps/web/.next
COPY --from=build /repo/apps/web/public ./apps/web/public
COPY --from=build /repo/apps/web/package.json ./apps/web/package.json
COPY --from=build /repo/apps/web/next.config.mjs ./apps/web/next.config.mjs
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/apps/web/messages ./apps/web/messages

RUN addgroup --system app && adduser --system --ingroup app app
USER app

WORKDIR /app/apps/web
EXPOSE 3000
CMD ["pnpm", "start"]
