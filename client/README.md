# MediAssist AI client

Modern hospital management and patient-care web application with a React + Vite client.

## Stack

- React + Vite
- React Router
- Tailwind CSS
- Lucide React
- Axios API client with cookie credentials

## Run locally

```bash
cd client
npm install
npm run dev
```

The Vite development server proxies `/api` requests to `http://localhost:3000` by default. Override the proxy target with `VITE_API_PROXY_TARGET` in `client/.env`.

## Authentication

Login and registration use the API. The client does not bundle account passwords; seeded demo credentials are configured server-side and doctor login emails are printed by the seed command.

## Project structure

- `src/pages/public` — marketing site
- `src/pages/patient` — patient portal
- `src/pages/doctor` — doctor portal
- `src/pages/admin` — admin portal
- `src/data` — mock JSON modules
- `src/services` — authentication, appointments, and care API clients

## Notes

- The API server and Prisma schema are in the sibling `server` directory.
- No real PHI should be used with this demo application.
- Authentication uses a server-managed httpOnly cookie; the JWT is not stored in `localStorage`.
- Authentication, appointments, medical records, prescriptions, medicine schedules/refills, reports, and deliveries use the API.
- Other hospital domains not covered by those workflows may still use mock data.
