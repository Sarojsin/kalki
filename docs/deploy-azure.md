# Deploying Kalki Store to Azure App Service (Linux, Docker)

Deployed state: **Azure App Service B1 (Linux, always-on) + Azure Container Registry + MongoDB Atlas M0 + Cloudinary**.
Always-on, no sleep, custom TLS, paid from the **Azure for Students $100 credit**.

| | |
|---|---|
| Resource group | `kalkistore-rg` |
| Region | `indiasouthcentral` |
| Registry | `kalkistoreacr.azurecr.io` |
| App Service plan | `kalkistore-plan` (B1, Linux, 1 worker) |
| Web App | `kalkistore` → https://kalkistore.azurewebsites.net |
| Final URL | https://kalkistore.com.np (after domain approval) |

### Region constraint (important)

This subscription has an **"Allowed resource deployment regions"** policy that only permits:
`indiasouthcentral`, `indonesiacentral`, `eastasia`, `japaneast`, `uaenorth`.

`centralindia` is **rejected**. Also, **ACR Tasks does not exist in `indiasouthcentral`**, so
`az acr build` fails there with `NoRegisteredProviderFound`. Images are built locally with
Docker and pushed to ACR instead (see step 3).

---

## 0. Prerequisites

- Azure CLI (optional but recommended) — install with `winget install --exact --id Microsoft.AzureCLI`, then `az login`.
- Docker Desktop running locally (Linux containers).
- **MongoDB Atlas → Network Access → add `0.0.0.0/0`.**
  App Service outbound IPs are not fixed, and Atlas rejects unlisted IPs at the TLS
  layer, not the network layer — the symptom is `SSL alert number 80`, not a timeout.

---

## 1. One-time resource creation

```bash
RG=kalkistore-rg; LOC=indiasouthcentral; ACR=kalkistoreacr; APP=kalkistore; PLAN=kalkistore-plan

az group create -n $RG -l $LOC
az acr create -g $RG -n $ACR --sku Standard --admin-enabled true
az appservice plan create -g $RG -n $PLAN --is-linux --sku B1
az webapp create -g $RG -p $PLAN -n $APP --deployment-container-image-name $ACR.azurecr.io/kalki:latest
```

Register resource providers first if the subscription is new:

```bash
az provider register -n Microsoft.ContainerRegistry
az provider register -n Microsoft.Web
```

## 2. Web app configuration

```bash
az webapp config appsettings set -g $RG -n $APP --settings \
  WEBSITES_PORT=3000 PORT=3000 NODE_ENV=production \
  WEBSITES_ENABLE_APP_SERVICE_STORAGE=false \
  APP_URL="https://kalkistore.com.np" MONGO_DB_NAME=kalki-store \
  NOTIFICATIONS_ENABLED=true LOG_LEVEL=info \
  DOCKER_REGISTRY_SERVER_URL="https://$ACR.azurecr.io" \
  DOCKER_REGISTRY_SERVER_USERNAME="<acr user>" \
  DOCKER_REGISTRY_SERVER_PASSWORD="<acr password>" \
  MONGO_URI="mongodb+srv://..." JWT_SECRET="<64 chars>" \
  TELEGRAM_BOT_TOKEN="..." TELEGRAM_CHAT_ID="..." \
  CLOUDINARY_CLOUD_NAME="..." CLOUDINARY_API_KEY="..." CLOUDINARY_API_SECRET="..."

az webapp config set -g $RG -n $APP \
  --always-on true --min-tls-version 1.2 --ftps-state Disabled --http20-enabled true
```

Notes:

- **`WEBSITES_PORT` and `PORT` must both be `3000`**, otherwise the container probe fails and you get 502.
- **`--always-on true` is the anti-sleep flag.** Without it App Service unloads the container after ~20 minutes idle. Requires Basic or higher (not F1).
- **`APP_URL` is required** — the code reads `APP_URL`, not `NEXT_PUBLIC_APP_URL`. Without it, canonical URLs, sitemap and every Telegram/email order link point at `https://kalki.store`.
- Registry auth uses admin credentials in app settings. The managed-identity path (`acrUseManagedIdentityCreds` + AcrPull) **fails on this subscription** because the deploying service principal has no `Microsoft.Authorization/roleAssignments/write`.
- `STORE_LAT` / `STORE_LNG` are inlined at build time by `next.config.ts`; they come from the Dockerfile builder stage, not from app settings.

## 3. Build and push

Image build is local; only the push touches Azure.

```bash
docker login kalkistoreacr.azurecr.io -u <acr user> --password-stdin
TAG=$(date +%Y%m%d-%H%M)
docker build --target runner --platform linux/amd64 -t kalkistoreacr.azurecr.io/kalki:$TAG .
docker push kalkistoreacr.azurecr.io/kalki:$TAG
az webapp config container set -g $RG -n $APP \
  --docker-custom-image-name kalkistoreacr.azurecr.io/kalki:$TAG
az webapp restart -g $RG -n $APP
```

**Always deploy a new tag, never just `latest`.** App Service caches the image it
already pulled, so pushing a new `latest` and restarting can leave the old
container running silently (symptom: your change "isn't deployed"). A fresh tag
forces a pull.

The Dockerfile uses `output: "standalone"` (set in `next.config.ts`), so the runtime stage is
`node server.js` on a minimal bundle instead of a full `node_modules` install. That drops the
final image from ~1.2 GB to a few hundred MB.

## 4. Verify

```bash
curl -s https://kalkistore.azurewebsites.net/api/health   # {"status":"ok","db":"up"}
```

| Check | Expected |
|---|---|
| `/api/health` | `{"status":"ok","db":"up"}` |
| `/` | storefront (redirects to `/en`) |
| `/admin/login` | login form |
| `/api/products` | JSON list |

`db:"down"` means Atlas is still blocking the IP — fix Network Access, not the app.

## 5. Seed production data

Run from your machine against Atlas; the app picks the data up immediately (no redeploy).

```powershell
$env:MONGO_URI="<atlas uri>"; $env:MONGO_DB_NAME="kalki-store"
npm run seed:defaults
node scripts/seed-admin.js <admin email> <strong password>
npm run products:import
npm run images:optimize        # 119 MB -> ~36 MB, in place, same filenames
node scripts/apply-product-images.js
```

`images:optimize` must run **before** `apply-product-images`, which writes
`/images/products/<file>` paths into `products.imageUrl`.

## 6. Image storage policy (hybrid)

Deliberate split, because the two kinds of image have different lifecycles:

| Kind | Where | Why |
|---|---|---|
| Catalogue photos (643 products, `public/images/products`) | **Repo + container image** | No bandwidth quota, no third-party dependency, git is the backup. Served by App Service. |
| Anything uploaded in `/admin` (new products, offers, QR code) | **Cloudinary** | Container disks are ephemeral — runtime uploads would vanish on redeploy. Only the URL is stored in `products.imageUrl`. |
| Payment proofs | **Cloudinary authenticated assets** | `signedProofUrl()` signs them per request; they are never public IDs. |

Why not all-Cloudinary: the free plan is **25 monthly credits** where 1 credit =
1 GB storage, 1 GB image bandwidth or 1,000 transformations. Moving ~36 MB of
catalogue photos there costs almost nothing in storage but pushes every product
page through that shared bandwidth pot (~1 GB per ~1,600 page views), and an
exhausted quota means product images break. Keep the catalogue local.

Optimize before linking images (same filenames, so no reference rewriting):

```bash
npm run images:optimize   # 119 MB -> 36 MB at 1200px / q78
```

On Windows, if Node reports `UNKNOWN: unknown error, open` while writing images,
stage them instead and copy with .NET:

```powershell
node scripts/optimize-images.js --out="$env:TEMP\kalki-img-stage"
# then copy each staged file over public\images\... with [IO.File] streams
```

### Filling the gaps: fetch → compress → upload

Products imported before an image existed have `imageUrl: ""` and render a
letter placeholder. Three stages fix that (all read `.env.local`):

```bash
npm run images:fetch-pending   # 1. download into public/images/products + log
npm run images:publish:dry     # 2. preview: compress + upload plan, no writes
npm run images:publish         # 3. WebP -> Cloudinary -> products.imageUrl
npm run images:enrich          # 1 + 3, for the whole backlog
```

- `--pending` targets every product whose `imageUrl` is empty **in MongoDB**
  (not a whole category), and uses each product's own category for the search
  query. Categories not passed to `--category` were never attempted before,
  which is why whole shelves were missing.
- `publish` compresses to WebP (≤1000 px, q78). The local original is moved to
  `data/published-images/` (gitignored) after Cloudinary confirms, so neither
  the repo nor the container carries a copy the shop does not serve.
- `products.imageUrl` is written **after** the upload succeeds, so a failure
  never leaves a dead URL. `imageSource` (`bing`, `open-food-facts`) and
  `imageUploadedAt` record provenance for the spot-check report.
- `data/image_publish_report.csv` lists every attempt; review it for wrong
  products instead of trusting the search blindly.
- Re-running is safe: published products are skipped, and `public_id` is the
  slugified product name, so a retry overwrites rather than duplicates.
- `apply-product-images` now skips products that already have an image (pass
  `--force` to override) and accepts `https://` log entries, so it can no longer
  replace a Cloudinary URL during a catalog re-import.

## 7. Custom domain (`kalkistore.com.np`)

Registrar DNS:

| Type | Name | Value |
|---|---|---|
| `A` | `@` | `<inboundIpAddress>` |
| `TXT` | `asuid` | `<customDomainVerificationId>` |
| `CNAME` | `www` | `kalkistore.azurewebsites.net` |
| `TXT` | `asuid.www` | `<customDomainVerificationId>` |

```bash
az webapp show -g $RG -n $APP --query inboundIpAddress -o tsv
az webapp show -g $RG -n $APP --query customDomainVerificationId -o tsv

az webapp config hostname add -g $RG --webapp-name $APP --hostname kalkistore.com.np
az webapp config hostname add -g $RG --webapp-name $APP --hostname www.kalkistore.com.np
az webapp config ssl create -g $RG -n $APP --hostname kalkistore.com.np
az webapp config ssl create -g $RG -n $APP --hostname www.kalkistore.com.np
az webapp config ssl bind -g $RG -n $APP --certificate-thumbprint <thumbprint> --ssl-type SNI
```

B1 supports the free managed certificate; F1 does not.

## 8. Redeploy

```bash
TAG=$(date +%Y%m%d-%H%M)
docker build --target runner --platform linux/amd64 -t kalkistoreacr.azurecr.io/kalki:$TAG . \
  && docker push kalkistoreacr.azurecr.io/kalki:$TAG \
  && az webapp config container set -g $RG -n $APP \
       --docker-custom-image-name kalkistoreacr.azurecr.io/kalki:$TAG \
  && az webapp restart -g $RG -n $APP
```

Add `DOCKER_ENABLE_CI=true` plus an ACR webhook to roll out on push instead.

## 9. Bills and online payment for cash orders

Every bill is rebuilt on request from the current settings, never stored:

| Route | Who | Notes |
|---|---|---|
| `GET /api/orders/<id>/invoice?t=<token>` | customer (order link) | `no-store`; add `&download=1` for an attachment |
| `GET /api/orders/<id>/invoice` | admin session | "Print bill" in Admin -> Orders -> one order |

Because nothing is cached, changing a payment QR in Admin -> Settings changes
every bill printed afterwards. Paper that was already printed keeps the old QR -
reprint it. The PDF attached to the Telegram "new order" message is a snapshot
for the same reason.

A cash-on-delivery order can be paid online before delivery. It starts at
`paymentStatus: not_required`, moves to `submitted` when the customer sends a
transaction ID or screenshot, then `verified` (or back to `not_required` if the
admin rejects it - the order stays alive and the rider collects cash).

The bill reflects that state, and the rider is the reason it does:

| Payment state | Bill shows |
|---|---|
| cash, unpaid | QR + amount + "cash also accepted" |
| `submitted` | no QR, **PAID ONLINE - DO NOT COLLECT CASH** (pending) |
| `verified` | no QR, **PAID ONLINE - DO NOT COLLECT CASH** |
| QR order | QR until settled, as before |

A QR image that cannot be fetched never breaks a bill: the label and account
details are printed as text instead.

## 10. Backups

The container is stateless, so redeploying never touches data. The risk is the
database itself: **Atlas M0 has no automatic backups**.

```bash
npm run db:backup          # -> backups/<timestamp>/*.json
npm run db:backup --out=D:\kalki-backups
```

Write it outside the repo if you can - the dumps contain customer names, phones
and addresses, so `backups/` is gitignored and must never be committed.

Recovery without a dump: `data/kalki-products.csv` + `data/product_images_log.csv`
rebuild the whole catalogue (`products:import` then `apply-product-images`).
Customer orders cannot be rebuilt, which is what makes the dump matter.

## 11. Cost

| Item | List price | Notes |
|---|---|---|
| App Service B1 Linux | ~$13/mo | from the $100 Student credit → ~7 months |
| ACR Standard | ~$20/mo | verify the 12-month Student registry benefit; otherwise `--sku Basic` (~$5/mo) |
| MongoDB Atlas M0 | $0 | |
| Cloudinary free | $0 | |

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| 502 / container won't start | port mismatch | `WEBSITES_PORT` = `PORT` = `3000` |
| App unloads after idle | Always On off | `--always-on true` |
| `/api/health` 503 `db: down` | Atlas IP allowlist | add `0.0.0.0/0` |
| `SSL alert number 80` in logs | Atlas rejecting the IP at TLS handshake | same as above |
| `RequestDisallowedByAzure` on create | region policy | use `indiasouthcentral` |
| `NoRegisteredProviderFound` for `listBuildSourceUploadUrl` | no ACR Tasks in region | build locally, `docker push` |
| `AuthorizationFailed` on roleAssignments | SP lacks Owner | use registry admin credentials |
| Order links point at `kalki.store` | `APP_URL` missing | set it in app settings |
| Images are letter placeholders | `imageUrl` empty | run `apply-product-images.js`, or `npm run images:fetch-pending && npm run images:publish` for products that never had a photo |
| A fetched photo shows the wrong product | the search accepted a title that merely shares words ("Family Tori" -> Tori Spelling) | set `imageUrl` to empty in admin (falls back to a placeholder) or rerun `publish` for it; the log then holds a `NOT_FOUND` row so the fetcher retries. Any photo is auto-published - review `data/image-review.html` and `data/image_publish_report.csv` after a batch |
| Container runs the seeder / `MONGO_URI is not set (check .env.local)` | image built from the last Dockerfile stage (`seed`) | build with `--target runner`; `seed` now precedes `runner` |
| `UNKNOWN: unknown error, open` while optimizing images | Windows security filter blocks Node writes | `--out=<dir>` staging + .NET copy |
| `/api/health` returns `db:down` but pages show products | a container from the previous image is still serving some requests (it booted while Atlas blocked the IP) | restart the app; `src/lib/db.ts` no longer caches a rejected connection |
| Canonical/sitemap URLs point at the wrong domain | `APP_URL` is a runtime app setting, and metadata routes are evaluated per request | set `APP_URL`, then restart; `/robots.txt` is `force-dynamic` for this reason |
