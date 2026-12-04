# Kalki Store — Runbook

How to run and validate the Kalki Store grocery-delivery app.

## Prerequisites

- Node.js 20+
- MongoDB Atlas cluster (or local MongoDB) reachable via `MONGO_URI`
- Optional third-party credentials: Telegram bot, Resend, Cloudinary

## Setup

```bash
# 1. Install (legacy peer deps required in this repo)
npm install --legacy-peer-deps

# 2. Copy env template and fill real values
cp .env.example .env.local

# 3. Seed defaults (settings + indexes)
npm run seed:defaults

# 4. Seed admin user
npm run seed:admin <email> <password>
#   (or set ADMIN_EMAIL / ADMIN_PASSWORD in .env.local, then: npm run set:password)

# 5. Remove ADMIN_EMAIL / ADMIN_PASSWORD from .env.local after seeding
```

## Development

```bash
npm run dev        # http://localhost:3000
```

## Validation (all should pass before deploy)

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # vitest
npm run build       # next build (uses stub env; must pass)
```

## Production

```bash
npm run build
npm run start
```

## Health & ops endpoints

- `GET /api/health` — health check
- `GET /api/store-config` — public store/delivery/payment config used by checkout

## Seeding / maintenance scripts

- `npm run seed:defaults` — delivery, payment, notification defaults + indexes
- `npm run seed:admin` — admin user from email/password args or env
- `npm run set:password` — rotate admin password

## Notes

- Storefront reads are non-throwing (empty state on DB failure) so builds work without a live DB.
- Admin session: JWT in httpOnly cookie (`kalki_admin`), 7-day TTL.
- Order access: 256-bit token in URL (`?t=`), stored as SHA-256 hash at rest.
- Notifications: Telegram + Resend email via `Promise.allSettled` in `lib/notifyOrder.ts`.
