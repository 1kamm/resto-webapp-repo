# Restaurant Staff Management System

Final project for SE.

Internal staff frontend built with React 18, Vite, TypeScript, Tailwind CSS, TanStack Query, Zustand, and MSW.

## Run

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@restaurant.id | admin123 |
| Waiter | waiter@restaurant.id | waiter123 |
| Chef | chef@restaurant.id | chef123 |
| Cashier | cashier@restaurant.id | cashier123 |

## Structure

- `src/features/*` — role feature code
- `src/shared/*` — shared UI, API, types, utilities, and role access config
- `src/mocks/*` — temporary MSW API
- `docs/api.md` — API contract

## Scripts

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm test`
- `npm run format`
