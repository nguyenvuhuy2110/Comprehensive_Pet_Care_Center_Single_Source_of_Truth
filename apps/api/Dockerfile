# ==============================================================================
# Pawfect Care API (NestJS + Prisma + Socket.IO) — Production Multi-Stage Image
# Build from monorepo root: docker build -f apps/api/Dockerfile -t pawfect-api .
# ==============================================================================

FROM node:22-alpine AS builder
WORKDIR /app

# Copy workspace manifests first for optimal Docker layer caching
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

RUN npm ci --workspace=@pawfect/shared --workspace=@pawfect/api --include-workspace-root

# Copy source code for shared contracts and NestJS API
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# Generate Prisma Client, build @pawfect/shared and compile NestJS API
ENV DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pawfect_care?schema=public"
RUN npm run build --workspace=@pawfect/shared \
  && npm run prisma:generate --workspace=@pawfect/api \
  && npm run build --workspace=@pawfect/api

# ------------------------------------------------------------------------------
# Runtime Stage
# ------------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/dist ./apps/api/dist

EXPOSE 4000

# Automatically apply Prisma migrations on Cloud PostgreSQL before starting API
CMD ["sh", "-c", "npx --workspace=@pawfect/api prisma migrate deploy && node apps/api/dist/main.js"]
