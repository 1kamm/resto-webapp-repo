import { http, HttpResponse } from "msw";

const users = [
  { userId: "u-admin", name: "Admin Utama", email: "admin@restaurant.id", role: "ADMIN", isActive: true },
  { userId: "u-waiter", name: "Andi Waiter", email: "waiter@restaurant.id", role: "WAITER", isActive: true },
  { userId: "u-chef", name: "Citra Chef", email: "chef@restaurant.id", role: "CHEF", isActive: true },
  { userId: "u-cashier", name: "Budi Kasir", email: "cashier@restaurant.id", role: "CASHIER", isActive: true }
] as const;

const passwords: Record<string, string> = {
  "admin@restaurant.id": "admin123",
  "waiter@restaurant.id": "waiter123",
  "chef@restaurant.id": "chef123",
  "cashier@restaurant.id": "cashier123"
};

export const handlers = [
  http.post("/api/auth/login", async ({ request }) => {
    const body = await request.json() as { email?: string; password?: string };
    const user = users.find((item) => item.email === body.email);
    if (!user || passwords[user.email] !== body.password) {
      return HttpResponse.json({ message: "Invalid credentials" }, { status: 401 });
    }
    return HttpResponse.json({ token: `mock-token-${user.role}`, user });
  }),
  http.post("/api/auth/logout", () => HttpResponse.json({ success: true })),
  http.get("/api/me", ({ request }) => {
    const token = request.headers.get("authorization");
    const role = token?.replace("Bearer mock-token-", "") as typeof users[number]["role"] | undefined;
    const user = users.find((item) => item.role === role);
    return user ? HttpResponse.json({ user }) : HttpResponse.json({ message: "Unauthorized" }, { status: 401 });
  }),
  http.get("/api/tables", () => HttpResponse.json([
    { tableId: "t-1", number: 1, capacity: 2, status: "AVAILABLE" },
    { tableId: "t-2", number: 2, capacity: 4, status: "OCCUPIED" },
    { tableId: "t-3", number: 3, capacity: 4, status: "AVAILABLE" },
    { tableId: "t-4", number: 4, capacity: 6, status: "INACTIVE" }
  ])),
  http.get("/api/menu-items", () => HttpResponse.json([
    { itemId: "m-1", name: "Nasi Goreng", category: "Makanan", price: 28000, isAvailable: true, isActive: true },
    { itemId: "m-2", name: "Ayam Bakar", category: "Makanan", price: 35000, isAvailable: true, isActive: true },
    { itemId: "m-3", name: "Es Teh", category: "Minuman", price: 8000, isAvailable: false, isActive: true }
  ])),
  http.get("/api/orders", () => HttpResponse.json([
    { orderId: "o-1001", tableId: "t-2", waiterId: "u-waiter", customerName: "Meja 2", orderDate: "2026-12-01T10:30:00+07:00", status: "IN_PROGRESS", totalAmount: 63000 },
    { orderId: "o-1002", tableId: "t-3", waiterId: "u-waiter", customerName: "Meja 3", orderDate: "2026-12-01T10:45:00+07:00", status: "READY", totalAmount: 28000 }
  ])),
  http.get("/api/reports/sales", () => HttpResponse.json({ total: 125000, paymentMethods: { CASH: 70000, QRIS: 55000 }, bestSelling: [] }))
];
