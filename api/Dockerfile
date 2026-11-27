# Build context = raiz do monorepo:
#   docker build -f api/Dockerfile -t vaquinha-api .

FROM oven/bun:1.4.2-slim

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV PORT=8080

# Só os manifests primeiro, pra aproveitar cache do bun install
COPY package.json bun.lock ./
COPY api/package.json ./api/
COPY apps/web/package.json ./apps/web/

RUN bun install --frozen-lockfile --production --ignore-scripts --filter '@vaquinha/api'

# Bun executa TypeScript direto — não há etapa de compilação
COPY tsconfig.json ./
COPY api/src ./api/src
COPY api/drizzle ./api/drizzle

WORKDIR /usr/src/app/api

USER bun

EXPOSE 8080

# Aplica as migrations e sobe a API
CMD ["sh", "-c", "bun src/db/migrate.ts && bun src/server.ts"]
