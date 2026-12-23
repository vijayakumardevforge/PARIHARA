# Deploying PARIHARA to Render + Supabase

This guide covers deploying **PARIHARA** using **Supabase** (PostgreSQL 18 / managed Postgres) for the database and **Render** for both the Spring Boot REST API (`backend/`) and React + Vite SPA (`frontend/`).

---

## Step 1: Set Up the Supabase Database

1. Create a new project in [Supabase](https://supabase.com) and choose a strong database password (keep it for Step 2).
2. Open **SQL Editor** in your Supabase dashboard:
   - Paste the full contents of [`backend/database/schema.sql`](backend/database/schema.sql) and click **Run** to create all 9 tables and indexes.
   - Paste the full contents of [`backend/database/seed.sql`](backend/database/seed.sql) and click **Run** to seed the 4 default categories (`Education`, `Medical`, `Emergency`, `Disaster Relief`).
3. Click **Connect** (top bar in Supabase) -> **Session pooler** (recommended for Render free/IPv4 instances because direct `db.<ref>.supabase.co` uses IPv6 by default):
   - Host looks like: `aws-0-<region>.pooler.supabase.com`
   - Port: `5432`
   - Database: `postgres`
   - User looks like: `postgres.<your-project-ref>`
   - Construct your JDBC URL with SSL required:
     ```text
     jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
     ```
   > If you use Supabase **Transaction pooler** (port `6543`) instead of Session pooler (`5432`), append `&prepareThreshold=0`:
   > `jdbc:postgresql://aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require&prepareThreshold=0`

---

## Step 2: Deploy Backend & Frontend on Render

You can either use the included [`render.yaml`](render.yaml) **Blueprint** or create the two services manually in Render.

### Option A — Deploy with Blueprint (`render.yaml`)
1. Push the latest repository changes to GitHub (`vijayakumardevforge/PARIHARA`).
2. In Render Dashboard, click **New + -> Blueprint**, connect your `PARIHARA` repo, and apply `render.yaml`.
3. Fill in the prompted secrets/URLs:
   - On **`parihara-api`**:
     - `DB_URL` = `jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require`
     - `DB_USERNAME` = `postgres.<your-project-ref>`
     - `DB_PASSWORD` = `<your-supabase-db-password>`
     - `ADMIN_SEED_PASSWORD` = `<strong-admin-password>` (seeds `admin@parihara.local` on first boot)
     - `CORS_ALLOWED_ORIGINS` = `https://<your-parihara-web-domain>.onrender.com`
   - On **`parihara-web`**:
     - `VITE_API_BASE_URL` = `https://<your-parihara-api-domain>.onrender.com` (no trailing slash)

### Option B — Manual Render Services Setup

1. **Backend Web Service (`parihara-api`):**
   - **New + -> Web Service** -> select `PARIHARA` repo.
   - **Root Directory:** `backend`
   - **Language / Runtime:** `Docker` (uses [`backend/Dockerfile`](backend/Dockerfile) with Java 21)
   - **Health Check Path:** `/api/categories`
   - **Environment Variables:**
     - `DB_URL` = `jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require`
     - `DB_USERNAME` = `postgres.<your-project-ref>`
     - `DB_PASSWORD` = `<your-supabase-db-password>`
     - `JWT_SECRET` = `<random-64-char-secret>`
     - `ADMIN_SEED_EMAIL` = `admin@parihara.local`
     - `ADMIN_SEED_PASSWORD` = `<strong-admin-password>`
     - `CORS_ALLOWED_ORIGINS` = `https://<your-frontend-service>.onrender.com`

2. **Frontend Static Site (`parihara-web`):**
   - **New + -> Static Site** -> select `PARIHARA` repo.
   - **Root Directory:** `frontend`
   - **Build Command:** `npm ci && npm run build`
   - **Publish Directory:** `dist`
   - **Environment Variable:**
     - `VITE_API_BASE_URL` = `https://<your-backend-service>.onrender.com` (no trailing slash)
   - **Rewrite Rule (already handled by `frontend/public/_redirects` too):**
     - Source `/*` -> Destination `/index.html` -> Action `Rewrite`

> **Important:** After creating both Render services, copy the exact `https://...onrender.com` URL of each service into the other's `CORS_ALLOWED_ORIGINS` (backend) and `VITE_API_BASE_URL` (frontend), then trigger a **Manual Deploy -> Clear build cache & deploy** on `parihara-web` so Vite bakes the production API URL into the bundle.

---

## Step 3: Verify Deployment

1. Open `https://<your-backend>.onrender.com/api/categories` — confirm it returns HTTP `200` with the 4 JSON categories (`Education`, `Medical`, `Emergency`, `Disaster Relief`).
2. Open `https://<your-frontend>.onrender.com/` — confirm the Home page loads and lists active campaigns cleanly.
3. Log in at `/login` with `admin@parihara.local` and your `ADMIN_SEED_PASSWORD`, then verify `/admin` loads dashboard metrics and audit logs without CORS errors.
4. Refresh a nested route like `/donor` or `/login` directly in the browser to confirm SPA rewrites (`_redirects`) return the app rather than a `404`.

> **Free Tier Note:** Render Free Web Services spin down after 15 minutes of inactivity; the first request after idle takes ~30–50 seconds to wake up. Also remove `ADMIN_SEED_PASSWORD` after first Admin creation if desired (it only creates the admin user if `admin@parihara.local` does not already exist).
