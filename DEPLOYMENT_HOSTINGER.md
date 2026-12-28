# Hostinger Deployment Guide — Aakhar Bhojpuri (Payload CMS v3 + SQLite)

> Do **not** deploy or push without verifying locally first. Keep `ALLOW_DEMO_UNLOCK=false` in production once live!

## 1. Why SQLite on Hostinger?
Payload CMS v3 officially supports **SQLite**, **PostgreSQL**, and **MongoDB** (no official MySQL adapter).
Using `@payloadcms/db-sqlite`:
- **Option A (Zero extra cost — Hostinger persistent disk):** Store `aakhar.db` on a persistent directory outside ephemeral build folders.
- **Option B (Recommended if scaling / multi-instance):** Point `DATABASE_URL` to a free **Turso** (`libsql://...`) cloud database + set `DATABASE_AUTH_TOKEN` — zero code changes.

## 2. Environment Variables on Hostinger Node.js App
```env
NODE_ENV=production
DATABASE_URL=file:/home/<user>/aakhar-data/aakhar.db
DATABASE_AUTH_TOKEN=
PAYLOAD_SECRET=<generate-64-char-random-hex>
STORAGE_ROOT=/home/<user>/aakhar-data/storage
ALLOW_DEMO_UNLOCK=false
NEXT_PUBLIC_SITE_URL=https://www.aakhar.co.in
NEXT_PUBLIC_EDITORIAL_EMAIL=aakharbhojpuri@gmail.com
```

> Make sure `/home/<user>/aakhar-data/storage/media`, `/home/<user>/aakhar-data/storage/private/magazine-pdfs`, and `/home/<user>/aakhar-data/storage/private/previews` persist across deployments.

## 3. Build & Run Commands
- **Install:** `npm install` (or `bun install`)
- **Build:** `npm run build`
- **Start:** `npm run start`
- **First-time Admin:** Visit `/admin` to create your production admin account (or run `bun run db:seed` and immediately change the seeded passwords!).

## 4. Managing Paid Magazines (Before Razorpay)
1. Upload the full PDF in Payload Admin → **Magazine Files** (`magazine-files` — strictly private).
2. Create/edit the issue in **Magazines**, pick the uploaded PDF, set `isPaid = true`, `priceInr = 49`, `freePreviewPages = 5`.
   - On save, Payload's `afterChange` hook automatically counts exact pages and writes a **physically trimmed 5-page preview PDF** using `pdf-lib`.
   - Locked readers hitting `/api/reader/magazines/[slug]/file` **never** receive pages past `freePreviewPages`.
3. To unlock a reader manually after receiving UPI/WhatsApp payment:
   - Go to Payload Admin → **Entitlements** → Create new → select **User** + **Magazine**. Access unlocks instantly!

## 5. Future Upgrades (Zero Rewrite)
- **Cloudflare R2 Storage:** Install `@payloadcms/storage-s3` and add the `s3Storage` plugin to `payload.config.ts` pointing at R2 credentials for `media` and `magazine-files`.
- **Razorpay Payments:** Add `app/api/reader/payments/razorpay/order/route.ts` and `webhook/route.ts` that verify the HMAC signature and insert an `orders` + `entitlements` record via Payload Local API.
