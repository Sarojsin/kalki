# Kalki Store — Operator Guide

How the grocery-delivery store works end to end, and how to operate it.

## Customer journey

1. **Browse** — storefront at `/[locale]` with home, categories, featured, promotions, search (`/search?q=...`).
2. **Cart** — `/cart` (client cart persisted in localStorage under `kalki_cart_v1`).
3. **Checkout** — `/checkout`:
   - Loads public config from `/api/store-config` (delivery tiers, store coords, payment availability).
   - Drops a pin on the map (Leaflet) or uses geolocation (`/api/store-config` → delivery calc).
   - Enters customer name / Nepali mobile / address / note.
   - Chooses **Cash on Delivery** or **QR payment** (based on `/api/store-config`).
   - Taps **Place order**.
4. **Order confirmation / payment** — `/order/[orderId]?t=...` or `/pay/[orderId]?t=...`:
   - Order access requires the `?t=` token; token is stored in localStorage (`kalki_order_token:<orderId>`).
   - Payment: QR + transaction ID, or upload payment screenshot (compressed client-side, ≤3 MB, then stored as Cloudinary authenticated asset).

## Owner operations (admin)

- **Login** — `/admin/login` via `/api/auth/login` (users collection + bcrypt, JWT httpOnly cookie).
- **Dashboard** — `/admin` (stats, recent orders, notify alerts).
- **Orders** — `/admin/orders` (filter by status / payment / search), detail at `/admin/orders/[id]`.
  - Status transitions via `/api/orders/[id]` (validated state machine).
  - Payment review via `/api/orders/[id]/payment-action` (verify/reject QR proofs).
  - Resend notification: `/api/admin/orders/[id]/notify`.
  - Regenerate customer link: `/api/admin/orders/[id]/regenerate-link`.
  - Signed proof URL: `/api/admin/orders/[id]/proof-url`.

## Notifications

- Single builder: `lib/orderMessage.ts`.
- Channels: Telegram (primary), Resend email (secondary) via `lib/notifyOrder.ts` (`Promise.allSettled`).
- Per-channel/per-event status recorded in `orders.notifications[]`.
- Both failed → owner alert + `notifyAlert` flag → dashboard surfaces it.

## Delivery & store hours

- Delivery: straight-line distance + tiers from `/api/store-config` + `lib/distance.ts`.
- Store open check: `lib/storeHours.ts` (`manuallyClosed`, per-day `closed`, hours window).
- Store closed → checkout blocks placing orders.

## Data retention

- **Permanent:** `products`, `categories`, `settings`, `users` (admin).
- **Temporary:** `orders` — TTL index on `createdAt` (7 days) auto-deletes customer orders
  (customer details, items, location, notifications) after 7 days.

## SEO & content pages

- Public pages: `/about`, `/delivery`, `/faq`, `/contact`, `/policies` (English and `/ne` Nepali).
- Generated files: `sitemap.xml` (products/categories, hreflang alternates), `robots.txt`, `llms.txt`.
- Structured data (JSON-LD): `GroceryStore`, `WebSite` + `SearchAction`, `Product` + `Offer`,
  `BreadcrumbList`, `FAQPage`.
- Canonical + hreflang alternates are set per page; cart, checkout, search, order and pay pages are `noindex`.
- Set `APP_URL` to the production domain so canonical/sitemap URLs are absolute and correct.



## Payments

- COD enabled/disabled via settings; QR list via Cloudinary uploads.
- Payment proofs stored as Cloudinary **authenticated** assets; admin gets signed URL.

## Go-live checklist (high level)

- Rotate all secrets (Telegram, Mongo, JWT, Cloudinary, admin).
- Separate preview/prod envs.
- Sentry / uptime monitoring after launch.
- Owner alert email + Telegram chat configured.
