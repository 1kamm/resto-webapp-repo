# Restaurant Staff Management System

Final project for SE.

Internal restaurant POS built with React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, and Zustand. Vercel Functions provide the API, with Supabase Postgres as persistent storage and app-managed email/password accounts.

## Run

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

## Backend setup (Supabase + Vercel)

1. Create a Supabase project and run `supabase/schema.sql`, then `supabase/seed.sql` in the Supabase SQL Editor.
2. Copy `.env.example` to `.env.local` for local serverless development. Fill `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `JWT_SECRET`. Keep the service-role key and JWT secret private; never add real values to Git or any `VITE_*` variable.
3. In Vercel project settings, add the same three server-side variables and set `VITE_DEMO_MODE=false`. Set `VITE_SHOW_DEMO_CREDENTIALS=true` only for a disposable public demo database. Redeploy after changing environment variables.
4. Import the repository into Vercel. The Vercel Functions under `api/` serve the backend; the frontend calls them on the same origin.

The staff accounts are managed by this application (not Supabase Auth). Passwords are stored as bcrypt hashes in `staff_users`; API access is protected by signed, expiring, revocable JWT sessions and role checks. The seeded credentials below are public demo credentials—change them before using a non-demo deployment. A public demo shares one database, so users can affect the same menu, tables, and orders.

For frontend-only testing without Supabase, `npm run dev` uses MSW and browser-local demo data by default. Set `VITE_DEMO_MODE=false` when running through `vercel dev` to exercise the real API. Demo data is isolated to each browser and is not shared across devices.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@restaurant.id | admin123 |
| Waiter | waiter@restaurant.id | waiter123 |
| Chef | chef@restaurant.id | chef1234 |
| Cashier | cashier@restaurant.id | cashier123 |

## Structure

- `src/features/*` — role feature code
- `src/shared/*` — shared UI, API, types, utilities, and role access config
- `src/mocks/*` — temporary MSW API
- `api/*` and `backend/*` — Vercel Functions and server-side auth/database helpers
- `supabase/*` — database schema and demo seed accounts
- `docs/api.md` — API contract

## Scripts

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm test`
- `npm run format`
- `npx vercel dev` (requires Vercel CLI and linked environment)
