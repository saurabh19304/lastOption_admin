# lastOption_admin (Admin Console)

Private Next.js admin console for LastOption. It talks **exclusively** to the private admin backend (`lastoption_backend_admin`), never to the public student backend (`lastOption_backend`).

## Architecture: How Admin, Backend, Database & Frontend Connect

```mermaid
flowchart LR
  subgraph AdminSide["Admin (Private)"]
    AUI["lastOption_admin<br/>Next.js (:3001 / Vercel)"]
    AAPI["lastoption_backend_admin<br/>Fastify (:4100 / Render)"]
    AREDIS["Admin Redis<br/>(sessions + rate limit)"]
  end

  subgraph Shared["Shared Data & Media"]
    DB[("Neon Postgres<br/>(neondb)")]
    SUPA["Supabase Storage (S3)<br/>bucket: lastoption-media"]
    PREDIS["Public Cache Redis<br/>(optional shared)"]
  end

  subgraph PublicSide["Student Site (Public)"]
    PAPI["lastOption_backend<br/>Fastify (:4000 / Render)"]
    FUI["lastOption_frontend<br/>Next.js (:3000 / Vercel)"]
  end

  AUI -- "/api/v1/* rewrite<br/>(BACKEND_API_URL server-only)" --> AAPI
  AAPI -- "Read/Write (owner role)" --> DB
  AAPI -- "Sessions & RBAC cache" --> AREDIS
  AAPI -- "DEL cache keys only" --> PREDIS
  AAPI -- "Signed S3 upload (WebP/PDF)" --> SUPA
  AAPI -- "POST HMAC webhook<br/>(/api/revalidate)" --> FUI

  PAPI -- "Read-only (lastoption_public)" --> DB
  PAPI -- "Read/Write API cache" --> PREDIS
  FUI -- "SSR/ISR fetch" --> PAPI
  FUI -- "Public image/PDF URLs" --> SUPA
```

### Key Separation Rules
- **Single shared Postgres database (Neon `neondb`), two DB roles:**
  - `lastoption_backend_admin` connects with the **owner** role (`DATABASE_URL`) — reads, writes, and runs Drizzle migrations (`npm run db:migrate`).
  - `lastOption_backend` connects with a **restricted** role (`lastoption_public`) — serves only public read/catalog/team/feedback endpoints (zero admin routes).
- **Separate Redis instances:**
  - `REDIS_URL` on `lastoption_backend_admin` is **admin-private** (stores opaque session tokens and login rate limits).
  - `PUBLIC_CACHE_REDIS_URL` (optional) points to the public backend's Redis so `lastoption_backend_admin` can **only delete stale cache keys** after mutations — it never writes public sessions or admin data there.
- **Admin backend URL stays hidden:**
  - `BACKEND_API_URL` is **server-only** (never `NEXT_PUBLIC_`, never rendered in JSX).
  - Browser requests always go to this app's own origin (`/api/v1/*`), which Next.js rewrites to `${BACKEND_API_URL}/v1/:path*` (see `next.config.ts`).
  - Server components call `BACKEND_API_URL` directly via `src/lib/server-auth.ts`.
  - Developers/managers given access only receive the hosted console URL and their login credentials.

## How Database & Live Frontend Sync Works

There is **no cron job or manual export** between Admin and the student site. Every mutation follows a 4-step pipeline:

1. **Write to shared Postgres (`neondb`):**
   Admin calls `/api/v1/admin/*` → Next.js proxies to `lastoption_backend_admin` → Drizzle writes the change directly to Neon Postgres (`subjects`, `questions`, `pyq_papers`, `diagrams`, `team_members`, `featured_listings`, `exam_timetable_entries`, etc.).
2. **Invalidate public Redis cache:**
   If `PUBLIC_CACHE_REDIS_URL` is configured, `lastoption_backend_admin` deletes the affected public cache keys on the public Redis (falls back to `REDIS_URL` if shared in dev). The next call to `lastOption_backend` reads fresh rows straight from Neon.
3. **Trigger Frontend ISR revalidation (HMAC webhook):**
   `lastoption_backend_admin` (`src/lib/revalidate.ts`) sends a signed `POST` to `MAIN_SITE_REVALIDATE_URL` (on `lastOption_frontend`, typically `/api/revalidate`) with:
   - JSON body: `{ tags, paths, timestamp }`
   - Headers: `x-lastoption-timestamp` and `x-lastoption-signature` (HMAC-SHA256 of `${timestamp}.${rawBody}` using `MAIN_SITE_REVALIDATE_SECRET`)
   - Timeout: `3s` (best-effort; logged as a warning if the frontend returns non-2xx or is unreachable).
4. **Student site serves fresh data:**
   `lastOption_frontend` revalidates the matching Next.js cache tags/paths and fetches updated JSON from `lastOption_backend` (which reads the same Neon Postgres DB).

> **Note:** You can also trigger step 3 manually from **Ops & Logs** (`/ops`) if you have the `ops.revalidate` permission.

## How Image & PDF Sync Works (Supabase Storage S3)

1. Before upload, `lastOption_admin` (`compressImageForUpload` in `src/lib/api-client.ts`) auto-compresses images client-side to **WebP** (max `1600px`, quality `0.80`; skips PDFs and files `< 120 KB`).
2. `lastoption_backend_admin` uploads the object to **Supabase Storage** via its S3-compatible endpoint (`S3_ENDPOINT`, `S3_REGION`, `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`).
   - *Supabase is used **only for object storage** (images/PDFs), NOT for the Postgres tables (`admin_users`, etc.).*
3. Only the resulting **public URL** (`R2_PUBLIC_BASE_URL` + storage key) and `storageKey` are saved in Neon Postgres (e.g., `team_members.photo_url`, `diagrams.public_url`, `pyq_papers.pdf_public_url`).
4. Both `lastOption_admin` and `lastOption_frontend` render that public Supabase URL directly — no file copying or syncing between backends is needed.

*(For local dev without S3 keys, set `UPLOADS_DIR` and `PUBLIC_UPLOADS_BASE_URL` on `lastoption_backend_admin` so files are written to a shared folder served by `lastOption_backend` `/v1/uploads/*`.)*

## Access Control Model (Silent RBAC)

- **Only the owner (`founder` role)** can manage accounts on **Access & Credentials** (`/access`):
  - `/access` is hidden for non-founders, gated with `PermissionGate founderOnly`, and `lastoption_backend_admin` independently returns stealth `404` on all `/v1/admin/access/*` endpoints for non-founders (even if `access.manage` were granted).
  - The UI cannot create/promote `founder` accounts, cannot grant `access.manage`, and hides edit/reset/delete actions on founder rows.
  - Owner password changes happen only on **Account & Security** (`/account`) using the current password.
- **Developers / managers / editors** see only the navigation items, routes, and buttons matching their granted `permissions` array — no locked icons, disabled tabs, or "restricted" messages.
- **Linked Team Profile:** On `/access`, the owner can link an account to a public roster slug (`admin_users.team_member_slug` → `team_members.slug`). On `/account`, that user sees their roster portrait, craft badge, role, ownership, bio, and links read-only via `GET /v1/auth/account/team-profile`.
- New accounts and password resets set `mustChangePassword = true`, prompting the user to set their own password in `/account`.

## Environment Variables Across Services

| Service | Variable | Purpose |
| --- | --- | --- |
| `lastOption_admin` | `BACKEND_API_URL` | **Server-only** URL of `lastoption_backend_admin` (e.g. `http://127.0.0.1:4100` or Render URL) |
| `lastOption_admin` | `NEXT_PUBLIC_MAIN_SITE_URL` | Public student site URL for "View Live Site" links |
| `lastoption_backend_admin` | `DATABASE_URL` | Neon Postgres **owner** connection URL (reads/writes/migrations) |
| `lastoption_backend_admin` | `REDIS_URL` | Admin-private Redis (sessions + rate limiting) |
| `lastoption_backend_admin` | `PUBLIC_CACHE_REDIS_URL` | Optional public Redis URL (used **only** to invalidate cache keys) |
| `lastoption_backend_admin` | `CORS_ORIGINS` | Exact allowed admin UI origin(s), comma-separated, **no trailing slash** |
| `lastoption_backend_admin` | `MAIN_SITE_REVALIDATE_URL` | Student frontend ISR endpoint (`https://<site>/api/revalidate`) |
| `lastoption_backend_admin` | `MAIN_SITE_REVALIDATE_SECRET` | Shared HMAC secret (must match `lastOption_frontend`) |
| `lastoption_backend_admin` | `S3_ENDPOINT`, `S3_REGION`, `R2_BUCKET_NAME`, `R2_PUBLIC_BASE_URL`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Supabase Storage S3 credentials and public bucket base URL |

## Local Configuration (`.env.local`)

```bash
# Server-only target of the admin backend (lastoption_backend_admin on 127.0.0.1:4100)
BACKEND_API_URL=http://127.0.0.1:4100
# Public student site base URL (for "View Live Site" links only)
NEXT_PUBLIC_MAIN_SITE_URL=http://localhost:3000
```

## Run Locally

```bash
npm install
npm run dev   # next dev -p 3001 -> http://localhost:3001
```

Make sure `lastoption_backend_admin` (`:4100`) is running. The public student site (`lastOption_frontend` `:3000` + `lastOption_backend` `:4000`) only needs to be running if you want to verify live public updates or trigger ISR revalidation.

## Quick Troubleshooting

| Symptom | Cause & Fix |
| --- | --- |
| `Origin https://... is not allowed by CORS` on `POST`/`PATCH`/`DELETE` (while `GET` works) | Browsers send `Origin` on mutating requests through the Next.js rewrite. Add the **exact** admin UI origin (no trailing `/`, no spaces) to `CORS_ORIGINS` on `lastoption_backend_admin` (Render). |
| `column "team_member_slug" does not exist` (or similar DB column error) | Run pending migrations from `lastoption_backend_admin` using the **Neon owner** `DATABASE_URL` (`npm run db:migrate`), or run the SQL from `src/db/migrations/` in **Neon SQL Editor** (not Supabase). |
| `relation "admin_users" does not exist` in Supabase SQL Editor | Expected — Supabase only holds Storage (`lastoption-media`). Run SQL migrations in **Neon**. |
| Image exists in Supabase but doesn't appear on student site | Verify the bucket is public, `R2_PUBLIC_BASE_URL` has no typo, and `lastOption_frontend` `BACKEND_API_URL` / `MAIN_SITE_REVALIDATE_*` point to the live public backend. |
| "Backend API appears unreachable" briefly | Usually a Render free-tier cold start or redeploy restart; check `/health/live` and `/health/ready` and refresh. |

## Scripts
- `npm run dev` — dev server on port `3001`
- `npm run build` / `npm start` — production build / start on port `3001`
- `npm run typecheck` — `tsc --noEmit`
