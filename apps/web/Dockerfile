# Build context = raiz do monorepo:
#   docker build -f apps/web/Dockerfile -t vaquinha-web .

# ============================
# STAGE 1 - BUILD
# ============================
FROM oven/bun:1.4.2-slim AS builder

WORKDIR /usr/src/app

COPY package.json bun.lock ./
COPY api/package.json ./api/
COPY apps/web/package.json ./apps/web/

RUN bun install --frozen-lockfile --ignore-scripts --filter '@vaquinha/web'

COPY apps/web ./apps/web

WORKDIR /usr/src/app/apps/web

ENV NEXT_TELEMETRY_DISABLED=1

RUN bun --bun next build

# ============================
# STAGE 2 - RUNTIME
# ============================
FROM oven/bun:1.4.2-slim AS production

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1

# output: 'standalone' já traz só o necessário do node_modules
COPY --from=builder /usr/src/app/apps/web/.next/standalone ./
COPY --from=builder /usr/src/app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /usr/src/app/apps/web/public ./apps/web/public

USER bun

EXPOSE 3000

CMD ["bun", "apps/web/server.js"]
