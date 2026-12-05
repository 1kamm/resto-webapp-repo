# Restaurant API

The production API is implemented as Vercel Functions in `api/` and uses Supabase
Postgres. Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and a random
`JWT_SECRET` (at least 32 characters) as server-side environment variables.
Set `VITE_API_URL=/api` and `VITE_DEMO_MODE=false` for production.
Set `VITE_SHOW_DEMO_CREDENTIALS=true` only when intentionally publishing a
disposable demo database.

The local MSW API starts automatically with `npm run dev`. It can also be enabled
in a production build with `VITE_DEMO_MODE=true`; that mode stores state in the
current browser and must not be used for real operations.

All endpoints except `POST /auth/login` require `Authorization: Bearer <JWT>`.
Accounts are app-managed; initial demo accounts are inserted by
`supabase/seed.sql`. JWT sessions expire after eight hours and are revoked on
logout. API role checks are enforced server-side.

## Implemented endpoints

- `POST /auth/login`
- `POST /auth/logout`
- `GET /me`
- `GET/POST /tables`
- `PATCH /tables/:tableId`
- `GET/POST /menu-items`
- `PATCH/DELETE /menu-items/:id` (DELETE archives the item)
- `PATCH /menu-items/:id/availability`
- `GET /orders?status=&tableId=`
- `POST /orders`
- `GET /orders/:id`
- `PATCH /orders/:id/status` (order transitions; cancellation requires `status: "CANCELLED"` and a `reason` of up to 500 characters)
- `POST /orders/:id/payment`
- `GET/POST /users`
- `PATCH /users/:userId`
- `GET /reports/sales?from=&to=`

Admins can archive staff accounts with `PATCH /users/:userId` and
`{"isArchived":true}`. Archived accounts are deactivated, signed-out sessions are
revoked, and order/payment history remains intact. Restore with
`{"isArchived":false}`; the account remains inactive until explicitly activated.
`GET /users` excludes archived accounts by default; `GET /users?includeArchived=true`
includes them for account restoration. For an existing database, run
`supabase/migrations/20261205183000_archive_staff_accounts.sql` in the Supabase
SQL Editor before deploying this feature. New installations get the column from
`supabase/schema.sql`.

Order creation, legal status transitions, payment recording, receipt generation,
and table release are executed by Postgres functions so each operation is atomic.
Admins can cancel any order that is pending, in progress, or ready; waiters can
cancel only their own orders in those states. Cancellation requires a reason,
records who cancelled and when, and releases the table when no other active
orders remain. Served and paid orders cannot be cancelled. For an existing
database, run `supabase/migrations/20261205_order_cancellation.sql` in the
Supabase SQL Editor before deploying the cancellation API. The full
`supabase/schema.sql` also contains these changes for new installations.
`POST /orders/:id/payment` returns the paid order and its generated receipt. The
receipt is stored in `restaurant_receipts` and includes its issue date, payment
method, cashier, order items, and total for display or printing. Menu and staff
changes are restricted to Admin; Chef can update menu availability and kitchen
status; Waiter can create and serve their own orders; Cashier can record payments.

The `vercel.json` rewrites route table, staff, and menu-item detail URLs to shared
handlers, preserving this API contract while keeping the function count within
Vercel Hobby's deployment limit.

The development mock is in `src/mocks/handlers.ts`.
