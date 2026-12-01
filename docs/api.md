# Mock API Contract

Set `VITE_API_URL=/api` for the included mock API or replace it with the real backend base URL.

- `POST /auth/login`
- `POST /auth/logout`
- `GET /me`
- `GET/POST/PATCH /tables`
- `GET/POST/PATCH/DELETE /menu-items`
- `PATCH /menu-items/:id/availability`
- `GET /orders?status=&tableId=`
- `POST /orders`
- `GET /orders/:id`
- `POST /orders/:id/items`
- `PATCH /orders/:id/status`
- `POST /orders/:id/cancel`
- `POST /orders/:id/payment`
- `GET /payments/:id/receipt`
- `GET/POST/PATCH /users`
- `GET /reports/sales?from=&to=`

The MSW implementation is in `src/mocks/handlers.ts`.
