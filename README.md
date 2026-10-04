# MediAssist AI (Frontend)

Modern hospital management and patient-care web application — **frontend only** with mock data.

## Stack

- React + Vite
- React Router
- Tailwind CSS
- Lucide React
- Axios (configured in `src/services/api.js` for future APIs)

## Run locally

```bash
cd mediassist-ai
npm install
npm run dev
```

## Demo login (development)

| Role    | Email                         | Password |
|---------|-------------------------------|----------|
| Patient | rahul.demo@mediassist.ai      | demo123  |
| Doctor  | priya.sharma@mediassist.ai    | demo123  |
| Admin   | admin@mediassist.ai           | demo123  |

## Project structure

- `src/pages/public` — marketing site
- `src/pages/patient` — patient portal
- `src/pages/doctor` — doctor portal
- `src/pages/admin` — admin portal
- `src/data` — mock JSON modules
- `src/services` — auth + API client (mock today, API-ready tomorrow)

## Notes

- No backend, database, or real PHI.
- Route protection uses mock session in `localStorage`.
- Replace service layer implementations when connecting real APIs.
