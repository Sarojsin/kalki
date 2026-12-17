# syntax=docker/dockerfile:1

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# APP_URL is baked into next.config.ts (canonical-host allowlist and redirects),
# so it must be present during `next build`, not only as a runtime setting.
ARG APP_URL
ARG NEXT_PUBLIC_APP_URL
ENV NEXT_TELEMETRY_DISABLED=1
ENV STORE_LAT=27.6707981
ENV STORE_LNG=85.2486751
ENV APP_URL=$APP_URL
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL
RUN npm run build

# One-off data seeding (docker-compose `seed` service / manual runs).
# IMPORTANT: this stage must stay ABOVE `runner`. Docker builds the LAST stage by
# default, so putting the seeder last makes a plain `docker build .` produce an
# image that runs the seed script instead of the web server.
FROM node:22-alpine AS seed
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/scripts ./scripts
CMD ["sh", "-c", "node scripts/seed-defaults.js && node scripts/seed-products.js && node scripts/seed-admin.js admin@kalki.store DevKalki2026"]

# Runtime image. `output: "standalone"` in next.config.ts emits a minimal
# server bundle, so no full node_modules install is needed here.
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
