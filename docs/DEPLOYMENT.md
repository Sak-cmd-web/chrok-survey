# Deployment Guide (Vercel + Railway)

## 1. Database & Backend on Railway

1. Create a new **Railway** project and provision a **PostgreSQL** database with **PostGIS** enabled (e.g., Railway PostgreSQL template with PostGIS, or run `CREATE EXTENSION IF NOT EXISTS postgis;` on a PostgreSQL service that includes the PostGIS package).
2. Add a second service in Railway connected to this GitHub repository for the backend (`apps/api`):
   - Railway automatically uses `apps/api/railway.json` (or set root directory to repository root and build/start commands):
     - **Build Command**: `npm ci && npm run build:shared && npm run prisma:generate && npm run build:api`
     - **Start Command**: `npm run prisma:deploy --workspace=apps/api && npm run start:prod --workspace=apps/api`
3. Configure Railway Backend Environment Variables:
   - `NODE_ENV=production`
   - `PORT=4000` (or Railway's injected `PORT`)
   - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
   - `JWT_SECRET=<64+ char random hex/base64 secret>`
   - `FINGERPRINT_SECRET=<64+ char random hex/base64 secret>`
   - `ALLOWED_ORIGINS=https://your-vercel-domain.vercel.app`
   - `COOKIE_SAME_SITE=lax`
   - `COOKIE_SECURE=true`
4. Run the initial database seed once (via Railway CLI `railway run npm run prisma:seed` with temporary `ADMIN_SEED_EMAIL` and strong `ADMIN_SEED_PASSWORD` environment variables, then remove `ADMIN_SEED_PASSWORD` from runtime variables).
5. Enable **Automated Backups** in Railway PostgreSQL settings and verify backup retention before launch.

## 2. Frontend on Vercel

1. Import the GitHub repository into **Vercel**.
2. Set the **Root Directory** to `apps/web` (or configure monorepo build settings):
   - **Install Command**: `cd ../.. && npm ci`
   - **Build Command**: `cd ../.. && npm run build:shared && npm run build:web`
3. Configure Vercel Environment Variables (server-side only):
   - `API_INTERNAL_URL=https://your-railway-api.up.railway.app`
4. Deploy. Because `apps/web/next.config.ts` rewrites `/api/:path*` to `${API_INTERNAL_URL}/api/:path*`, all browser requests stay same-origin over HTTPS and `HttpOnly; Secure; SameSite=Lax` admin cookies work seamlessly.

## 3. Post-Deployment Verification Checklist

- [ ] Confirm `GET https://your-vercel-domain.vercel.app/api/health` returns `{"status":"ok"}`.
- [ ] Verify `GET https://your-vercel-domain.vercel.app/api/admin/reports` without a cookie returns `401 Unauthorized`.
- [ ] Submit a test flood report via `/report`, verify it appears in `/admin`, test Verify/Edit/CSV Export, then mark or clean up the test entry.
- [ ] Confirm `.env` files are not tracked in Git (`git status`).
