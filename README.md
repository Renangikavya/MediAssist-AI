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

## Production deployment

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
