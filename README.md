# MediAssist AI

Hospital management and patient-care application, organized as a React client and an Express API server.

## Structure

- `client/` — React + Vite frontend using authenticated API data
- `server/` — Express API, Prisma setup, validation, and error handling

## Development setup

1. Install client dependencies: `cd client && npm install`.
2. Install server dependencies: `cd server && npm install`.
3. Copy `server/.env.example` to `server/.env`, set `DATABASE_URL`, replace `JWT_SECRET` with a random value of at least 32 characters, and set `OPENAI_API_KEY` if AI chat is enabled.
4. (Optional) Copy `client/.env.example` to `client/.env` to override the Vite proxy target.
5. In separate terminals, run `cd server && npm run dev` and `cd client && npm run dev`.

The client proxies `/api` to `http://localhost:3000` by default. The API liveness endpoint is `http://localhost:3000/api/health`; it does not query the database.

## Authentication and patient access

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` manage patient registration and cookie-backed sessions.
- JWTs are held in an httpOnly, same-site cookie; the client does not persist the token.
- `GET /api/doctors/me/patients` lists only patients related to the authenticated doctor. `GET /api/patients/:patientId` applies patient-self, doctor-relationship, or admin access checks.
- Appointment list, slot lookup, booking, approval, rejection, cancellation, and rescheduling are served from `/api/appointments`; notification creation is transactional with each change.
- Slot capacity is 10 pending/confirmed registrations per doctor/date/time. Booking and slot-moving/approval operations serialize with PostgreSQL transaction advisory locks.
- Care APIs expose role-scoped medical records, prescriptions, dose schedules, medicine stock, reports, refills, and deliveries. Doctors can add records, prescriptions, diagnostic reports, and follow-up dates only for patients in their care; patients only access their own care data.
- Admin APIs under `/api/admin` manage patients, doctors, departments, inventory, notifications, and audit history. `/api/admin/dashboard` returns database-derived operational counts.
- Public, read-only `/api/catalog/doctors` and `/api/catalog/departments` endpoints power the provider directory and appointment booking. The live API provider is `CareDataContext`; client pages no longer consume fixture arrays.
- `POST /api/ai/chat` is patient-authenticated. Configure `OPENAI_API_KEY` in `server/.env` (and optionally `OPENAI_MODEL` or an HTTPS-compatible `OPENAI_BASE_URL`). Recent chat history and only the logged-in patient's records matching the current topic are sent to the provider; patient names, IDs, and unrelated record categories are omitted. Emergency messages are answered with urgent-care directions without calling the LLM, and diagnosis/prescribing requests are blocked.
- Report, refill, dose, prescription, and delivery status changes are validated against explicit transitions. Reports are stored outside the public web root, accept PDF/JPEG/PNG up to 10 MB, and can be downloaded only by the owning patient, report doctor, or an admin after the report is available. Patient/admin-doctor profile photos accept signature-checked JPEG/PNG/WebP up to 5 MB.

## Checks

- Client production build: `cd client && npm run build`
- Prisma schema validation: `cd server && npm run prisma:validate`
- Prisma Client generation: `cd server && npm run prisma:generate`
- Create/update the local schema: `cd server && npm run prisma:migrate`
- The checked-in initial migration is for an empty database. Baseline an existing database created outside Prisma migrations before applying it; do not run the initial migration over existing tables.
- Local-only development seed: `cd server && npm run seed`. Dates are refreshed at seed time using the Asia/Kolkata calendar day; date of birth fields are retained. The demo seeder refuses to run with `NODE_ENV=production`.
- Appointment unit tests: `cd server && npm test`
- Database concurrency and care-workflow integration tests: set `TEST_DATABASE_URL` to a migrated, disposable PostgreSQL test database, then run `cd server && npm test`.

The seed is safe to rerun locally: it upserts fixture records by stable IDs and refreshes appointment, report, care, delivery, notification, and audit dates. Fixture modules under `client/src/data/` are imported only by the seed script; no client pages import those mock records. Seed account passwords are bcrypt-hashed. Never use demo accounts or run the fixture seed in production.

## Portfolio demo deployment (Vercel + Render + Supabase Postgres)

Use **fake data only** for the public portfolio demo. Do **not** run `npm run seed` with `NODE_ENV=production` bypassed, and never commit `.env` files or secrets.

### Free-tier limits & costs

| Service | Free tier | Notable limits | First paid tier |
| --- | --- | --- | --- |
| **Vercel** (client) | `$0/mo` Hobby (non-commercial) | 100 GB Fast Data Transfer/mo, 1M CDN requests/mo, 1M function invocations/mo, 2,048 routes/deployment, **120 s proxy rewrite timeout** | Pro (usage-based/per seat) |
| **Render** (API server) | `$0/mo` Free Web Service | 0.1 CPU / 512 MB RAM, 750 instance hrs/mo, **spins down after 15 min idle** (~1 min cold start), **ephemeral disk**, **no Persistent Disk**, **no `preDeployCommand`** | Starter `$7/mo` (always-on) + Persistent Disk `$0.25/GB/mo` |
| **Supabase** (Postgres) | `$0/mo` Free | Up to 2 active projects, **500 MB database**, 5 GB egress, 1 GB file storage, **pauses after 7 days of inactivity** (manual unpause or periodic keep-alive) | Pro (no pause, optional IPv4 add-on) |

### 1. Database (Supabase Postgres)

- Create a Supabase project and copy the **Supavisor Session Pooler** connection string (**port `5432`**, e.g. `postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`).
- Avoid the direct host (`db.<ref>.supabase.co`) on Render Free: it is IPv6-only unless you buy Supabase's IPv4 add-on, whereas Render outbound traffic is IPv4-only.
- Session Pooler on port `5432` supports both `prisma migrate deploy` (advisory locks) and runtime queries on IPv4.

### 2. API server (Render)

- Deploy using the included [render.yaml](render.yaml) Blueprint (or mirror its settings manually with Root Directory `server`).
- `buildCommand` runs `npm ci --include=dev && npx prisma generate && npx prisma migrate deploy` because Render Free does not support `preDeployCommand`, and `--include=dev` keeps the pinned Prisma CLI available under `NODE_ENV=production`.
- When upgrading to Render Starter+, move `npx prisma migrate deploy` to `preDeployCommand`.
- Required environment variables in Render's dashboard:
  - `NODE_ENV=production`
  - `DATABASE_URL` = Supabase Session Pooler URL (`:5432`)
  - `JWT_SECRET` = auto-generated (32+ chars)
  - `CORS_ORIGIN` = exact HTTPS Vercel origin, no trailing slash (e.g. `https://your-app.vercel.app`; comma-separated if adding a custom domain)
  - `TRUST_PROXY=true` and `TRUST_PROXY_HOPS=2` (Browser → Vercel Edge → Render Proxy → Express = 2 hops)
  - `OPENAI_API_KEY` = optional (leave blank to fail closed with `503` for non-policy AI chat prompts)

### 3. Client & same-origin `/api` proxy (Vercel)

- Import the repo in Vercel with **Root Directory** set to `client`, **Build Command** `npm run build`, **Output Directory** `dist`.
- Keep `VITE_API_URL` unset (or set to `/api`) so all API calls stay same-origin.
- Replace `REPLACE_WITH_YOUR_RENDER_SERVICE.onrender.com` in [client/vercel.json](client/vercel.json) with your actual Render API hostname **before** deploying.
- Because `mediassist_session` is a host-only `HttpOnly; Secure; SameSite=Lax; Path=/api` cookie and `/api/:path*` is proxied through Vercel, login cookies remain first-party/same-origin on the Vercel domain.

### 4. Where uploaded files persist

- [server/src/services/privateFiles.js](server/src/services/privateFiles.js) writes report PDFs/images and profile photos to local disk at `UPLOAD_DIR` (default `private-uploads`).
- **On Render Free**, local disk is **ephemeral** — files are deleted on every restart, redeploy, or spin-down (while DB rows retain `fileStorageKey` / `profilePhotoKey`, so downloads will return `404` after a reset).
- **On Render Starter+**, attach a Persistent Disk (e.g. mounted at `/var/data/private-uploads`) and set `UPLOAD_DIR=/var/data/private-uploads` so files survive restarts/deploys (single instance only).
- For multi-instance hosting or durable uploads on a free tier, migrate the storage adapter to private object storage (such as a private Supabase Storage bucket or S3/R2).

### 5. One-time demo staff bootstrap (safe in production)

Run [server/scripts/bootstrapDemoStaff.js](server/scripts/bootstrapDemoStaff.js) **once** (e.g. from Render Shell or locally against the Supabase `DATABASE_URL`) using strong, distinct passwords supplied via environment variables:

```bash
cd server
BOOTSTRAP_ADMIN_EMAIL=admin@mediassist.ai \
BOOTSTRAP_ADMIN_NAME="Demo Admin" \
BOOTSTRAP_ADMIN_PASSWORD="<16+ char strong unique password>" \
BOOTSTRAP_DOCTOR_PASSWORD="<different 16+ char strong unique password>" \
npm run bootstrap:demo-staff
```

- Creates only fake departments, the admin account, and fake demo doctor profiles/schedules (no fake patient/clinical data).
- Enforces strong passwords (16–72 bytes, upper/lower/number/symbol, no common/demo words) and refuses to reuse the admin password for doctors.
- Never prints passwords, never bypasses `NODE_ENV=production`, and skips any existing account without overwriting its password.

## Production deployment (general)

1. **Provision PostgreSQL.** Create a production database, restrict network access to the API service, enable provider-supported TLS, and configure a `DATABASE_URL` with the production credentials. Take a backup before applying schema changes.
2. **Configure server secrets and origins.** Set `NODE_ENV=production`, a unique high-entropy `JWT_SECRET`, `DATABASE_URL`, `CORS_ORIGIN` to the exact HTTPS frontend origin(s), and `OPENAI_API_KEY` if chat is enabled. Keep `.env` and provider credentials in the hosting platform’s secret manager, never in the client build or repository. Keep `TRUST_PROXY=false` unless the API is behind a known trusted proxy chain. When enabled, set `TRUST_PROXY_HOPS` to the exact number of trusted hops; the nearest proxy must overwrite forwarded headers.
3. **Configure private file storage.** Set `UPLOAD_DIR` to a writable persistent volume outside the static web root. Restrict filesystem permissions, encrypt and back up the volume, and monitor disk usage. The current storage adapter is local-disk based; multi-instance deployments need shared private object storage or a shared mounted volume.
4. **Build the client.** Run `cd client && npm ci && VITE_API_URL=https://api.example.com/api npm run build` (omit the variable when a same-origin `/api` reverse-proxy is used), then serve `client/dist` over HTTPS with SPA fallback routing. Keep frontend and API on the same site so the httpOnly `SameSite=Lax` session cookie works; configure the matching frontend origin in `CORS_ORIGIN`.
5. **Deploy the API and migrations.** In the server release, run `cd server && npm ci && npx prisma generate && npx prisma migrate deploy`, then start with `cd server && npm start`. Do not run `prisma migrate dev` or `npm run seed` in production. The checked-in initial migration targets an empty database; baseline any existing database before using deploy migrations.
6. **Verify the release.** Confirm `/api/health`, HTTPS cookie login/logout, CORS and Origin checks, role-protected admin/file routes, report upload/download permissions, persistent private uploads, and AI behavior. Run `cd server && npm test` and the client production build in CI. Use a disposable migrated PostgreSQL instance for the integration test.

## Security review notes

- Helmet headers, exact-origin checks for mutating browser requests, httpOnly/SameSite cookies, bcrypt/JWT role checks, role-scoped queries, upload size/type checks, and per-IP login/registration limits are enabled. The production API requires an Origin on mutating requests.
- Login and AI rate-limit stores are process-local. Use a shared limiter store and request monitoring before scaling to multiple API instances; configure the trusted proxy correctly so IP limits use the client IP.
- Uploads are stored privately and served with `nosniff`; there is no malware scanner or document sanitizer. Keep the upload volume private, backed up, and monitored, and consider adding scanning for higher-risk deployments.
- The AI policy filters emergencies and direct diagnosis/prescribing requests, but model instructions and regex filters are safeguards, not clinical guarantees. The app directs medical decisions to clinicians; review provider retention and privacy terms before enabling the integration.
- The current dependency audit reports high advisories in the existing Prisma/Zod dependency chain. Review and resolve those upstream advisories before a production release; avoid major-version upgrades without running the full test suite.
