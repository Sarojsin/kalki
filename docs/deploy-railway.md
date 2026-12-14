# Deploying Kalki Store to Railway

Railway Hobby: **$5/month minimum**, usage metered (RAM $10/GB-month, CPU
$20/vCPU-month, egress $0.05/GB, builds free). The $5 subscription is credited
against usage, so a low-traffic store bills **$5 flat** — roughly Rs 675.

Always-on is included on Hobby. Sleeping ("Serverless") must stay **off**: the
Mongo connection pool keeps the service awake anyway, and a cold boot can serve
a 502 to the first customer of the day.

## Why Railway replaced Azure

| | Azure App Service B1 + ACR | Railway Hobby |
|---|---|---|
| Monthly | ~Rs 2,654 | ~Rs 675 |
| Ops | Managed | Managed |
| Always-on | Yes | Yes |
| TLS + custom domain | Managed cert (Basic+) | Managed, 2 domains |
| Cost model | Fixed reservation | Metered, hard cap available |

The application code is unchanged: the same `Dockerfile` (`runner` stage) and
the same MongoDB Atlas + Cloudinary backends. Railway builds the Dockerfile's
**last stage**, which is `runner` — the `seed` stage deliberately sits above it.

## 1. Before you deploy

1. **Revoke any token you pasted into chat.** Railway → Account → Tokens. Issue a
   new one only when a CLI deploy is needed; never commit it.
2. `npm run db:backup` — Atlas M0 has no automatic backups.
3. Keep Azure running. **Do not delete the App Service until Railway has served
   production traffic for a week.** The cost of overlap is one month of the old
   bill; the cost of deleting early is a dead store.

## 2. Create the service

1. Railway → **New Project → Deploy from GitHub repo** → `Sarojsin/kalki`.
   Install the Railway GitHub App on that repository if prompted.
2. Service → **Settings → Source**: branch `main`,
   **Builder: Dockerfile**, Dockerfile path `Dockerfile`.
   `railway.json` in the repo already declares this plus the healthcheck.
3. **Settings → Region: Singapore** (~80–110 ms to Kathmandu).
4. Do **not** enable Serverless / App Sleeping.

## 3. Variables

Service → **Variables**. Copy values from `.env.local` and the Azure app
settings; nothing else is required.

| Variable | Notes |
|---|---|
| `MONGO_URI` | Atlas SRV string. Use the `kalki-store` database user |
| `MONGO_DB_NAME` | `kalki-store` |
| `JWT_SECRET` | Same 64-char secret as Azure, or every existing admin/customer session is invalidated |
| `APP_URL` | `https://kalkistore.com.np` — drives canonicals, sitemap, emails and order links |
| `NEXT_PUBLIC_APP_URL` | Same value. **Build-time** (see below) |
| `NEXT_PUBLIC_OWNER_WHATSAPP` | Build-time |
| `STORE_LAT`, `STORE_LNG` | Public store coordinates for the delivery map |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Order notifications (optional) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Admin image upload + existing photos |
| `NOTIFICATIONS_ENABLED` | `true` |
| `LOG_LEVEL` | `info` |

`PORT` is injected by Railway; do not set it. `NODE_ENV=production` comes from
the Dockerfile.

### Build-time vs runtime

`NEXT_PUBLIC_*` values are inlined into the client bundle **at build time**, and
`next.config.ts` bakes its header rules (including the staging noindex rule)
into the standalone route manifest at build time too. Railway exposes service
variables to the build, so set every variable **before the first deploy**. If
you later change `APP_URL`, press **Redeploy** — a restart is not enough.

## 4. Cap the bill

Service/project → **Usage → Cost control**: set a **hard limit of $7**. Railway
takes the workload offline at the limit instead of billing past it. Usage-based
pricing plus an unmonitored endpoint is how a $5 plan becomes a $50 invoice.

Expected monthly usage for ~20–30 visits/day:

| Resource | Usage | Cost |
|---|---|---|
| RAM | ~0.25 GB average | ~$2.50 |
| CPU | ~3–5% of a vCPU | ~$0.60–1.00 |
| Egress | 1–2 GB (photos are served by Cloudinary) | ~$0.10 |
| **Billed** | stays under the $5 credit | **$5** |

## 5. First deploy and verification

Deploy, then in Railway → **Networking** click **Generate domain** and check, in
order:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://<service>.up.railway.app/api/health
curl -s https://<service>.up.railway.app/api/health          # expect {"status":"ok","db":"up"}
curl -sI https://<service>.up.railway.app/ | findstr /i "content-security x-robots"   # noindex + CSP
curl -s https://<service>.up.railway.app/robots.txt          # expect Disallow: / on the preview host
curl -s -o /dev/null -w "%{http_code}\n" https://<service>.up.railway.app/product/nepal-gas-14-2-kg-cylinder
```

Then click through: homepage in `en` and `ne`, a category, a product slug URL, add
to cart, checkout with cash on delivery, the order page, **Download bill** (PDF
with the shop QR), and `/admin/login` + an image upload (proves Cloudinary
credentials).

The preview domain must respond with `X-Robots-Tag: noindex, nofollow` and
`Disallow: /`; if either is missing, `APP_URL` was not set at build time — fix
the variable and redeploy.

## 6. Atlas network access

Railway's static outbound IPs are **Pro-only ($20)**, so on Hobby the Atlas
allowlist stays at `0.0.0.0/0`. That is the same exposure as the Azure setup and
acceptable as an interim, but it is not an improvement: while it is in place the
database relies on credentials alone. Revisit if you move to a host with a fixed
IP, or upgrade to Pro.

## 7. Cut over the domain (after `kalkistore.com.np` is approved)

1. Railway → **Settings → Networking → Custom Domain** → add `kalkistore.com.np`.
2. At the DNS provider, point the apex `A`/`ALIAS` record at Railway's target and
   `www` CNAME at it. Remove the Azure records.
3. Wait for the certificate to show **Valid** in Railway.
4. Verify on the real domain, not the preview:

```bash
curl -sI https://kalkistore.com.np/ | findstr /i "content-security"   # no X-Robots-Tag
curl -s  https://kalkistore.com.np/robots.txt                          # Allow: / and the sitemap
```

5. Keep Azure alive one more week, then retire it:

```bash
az webapp delete -g kalkistore-rg -n kalkistore
az appservice plan delete -g kalkistore-rg -n kalkistore-plan --yes
az acr delete -g kalkistore-rg -n kalkistoreacr --yes
```

Deleting the plan and the registry is what actually stops the bill — deleting
only the web app leaves both billing.

## 8. Rollback

DNS is the switch. Until Azure is deleted, revert the DNS records and the old
hostname serves again within the TTL. After deletion, rollback means redeploying
the same image tag to a new App Service plan (~15 minutes, full list price).

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Build fails at `npm ci` | lockfile/peer conflict | the build uses `--legacy-peer-deps`; check the log for a different cause |
| Deploy succeeds, healthcheck fails | `/api/health` returns 503 `db: down` | Atlas allowlist or a wrong `MONGO_URI` |
| 502 on first request after idle | Serverless enabled | turn Serverless **off** |
| Canonicals / sitemap point at the wrong host | `APP_URL` unset at build | set it, then **Redeploy** |
| Bill above $5 | traffic, a bot or a loop | check Usage, keep the $7 hard limit |
| Admin login rejected after migration | `JWT_SECRET` differs | restore the Azure value and redeploy |
| Old customer order links 404 | links embed the old host | reissue from admin → **New customer link** |
