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

## Docker (local demo / team member run)

Uses two containers: local **MongoDB 8** + the Next.js **app**.

```bash
# Production-like run (seeds demo data automatically on first boot)
docker compose up --build

# Dev run with hot reload
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

- App: http://localhost:3000
- MongoDB: `mongodb://mongo:27017/kalki-store` (volume `mongo-data`)
- Seeded admin: `admin@kalki.store` / `DevKalki2026`
- No real secrets are included — only local dev placeholders are used inside the compose files.

## Health & ops endpoints

- `GET /api/health` — health check
- `GET /api/store-config` — public store/delivery/payment config used by checkout

## Seeding / maintenance scripts

- `npm run seed:defaults` — delivery, payment, notification defaults + indexes
- `npm run seed:admin` — admin user from email/password args or env
- `npm run set:password` — rotate admin password

## Product import from the shop's Excel sheet

The owner's master workbook is **not** stored in the repository — its VAT register
sheet holds supplier PAN numbers and purchase values. Only the cleaned export in
`data/` is committed.

```bash
# 1. Read the workbook and write the refined CSVs into data/
npm run products:build

# 2. Check what would be imported, without touching the database
npm run products:dry-run

# 3. Import (creates categories, upserts products by name + unit)
npm run products:import
```

Re-running is safe: products are matched on **name + unit**, so nothing is
duplicated and a price the owner has edited in the admin panel is never
overwritten by a re-import.

### Output files

| File | Contents |
|---|---|
| `data/kalki-products.csv` | Sellable catalog, one row per product |
| `data/needs-review.csv` | Every held-back row, with reason and suggested action |

### How the source workbook is treated

- **Sheet14 is the source of truth.** It is the only sheet with a complete,
  consistent product master (name, code, unit, category, sell price, cost).
- **Sheet12 and `product Lists`** are used only to backfill products whose code
  does not appear on Sheet14, plus stock and barcode figures.
- **Sheet8 is ignored entirely.** Its lower block reuses product codes already
  assigned to other products, so its prices cannot be trusted.
- **`opening sheet`** is an opening stock count with almost no prices; names that
  exist nowhere else are listed in `needs-review.csv`.
- **`Sheet9` is a VAT purchase register**, not product data.

### What is held back rather than guessed

Tobacco products, rows with no selling price, items priced below cost, negative
costs, pack-size price inversions, rows that share a name and unit at two
different prices, and names that cannot be classified confidently. Each one is
listed in `needs-review.csv` with the reason and what to do about it.

## Notes

- Storefront reads are non-throwing (empty state on DB failure) so builds work without a live DB.
- Admin session: JWT in httpOnly cookie (`kalki_admin`), 7-day TTL.
- Order access: 256-bit token in URL (`?t=`), stored as SHA-256 hash at rest.
- Notifications: Telegram + Resend email via `Promise.allSettled` in `lib/notifyOrder.ts`.
