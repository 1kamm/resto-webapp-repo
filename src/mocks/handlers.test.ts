// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setupServer } from "msw/node";
import { handlers } from "./handlers";

class TestStorage implements Storage {
  private values = new Map<string, string>();

  get length(): number { return this.values.size; }
  clear(): void { this.values.clear(); }
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  key(index: number): string | null { return Array.from(this.values.keys())[index] ?? null; }
  removeItem(key: string): void { this.values.delete(key); }
  setItem(key: string, value: string): void { this.values.set(key, String(value)); }
}

const server = setupServer(...handlers);
const apiUrl = `${window.location.origin}/api`;

beforeAll(() => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: new TestStorage()
  });
  server.listen({ onUnhandledRequest: "error" });
});

beforeEach(() => localStorage.clear());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("demo restaurant order workflow", () => {
  it("creates an order, advances it through service, and releases the table after payment", async () => {
    const createResponse = await fetch(`${apiUrl}/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer mock-token-u-waiter"
      },
      body: JSON.stringify({
        tableId: "t-1",
        waiterId: "u-waiter",
        items: [{ itemId: "m-1", quantity: 2 }]
      })
    });
    expect(createResponse.status).toBe(201);
    const created = await createResponse.json() as { orderId: string; totalAmount: number };
    expect(created.totalAmount).toBe(56000);

    for (const status of ["IN_PROGRESS", "READY", "SERVED"]) {
      const response = await fetch(`${apiUrl}/orders/${created.orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer mock-token-${status === "SERVED" ? "u-waiter" : "u-chef"}`
        },
        body: JSON.stringify({ status })
      });
      expect(response.status).toBe(200);
    }

    const paymentResponse = await fetch(`${apiUrl}/orders/${created.orderId}/payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer mock-token-u-cashier"
      },
      body: JSON.stringify({ method: "QRIS" })
    });
    expect(paymentResponse.status).toBe(200);
    const payment = await paymentResponse.json();
    expect(payment).toMatchObject({
      order: { orderId: created.orderId, status: "PAID", paymentMethod: "QRIS" },
      receipt: {
        receiptId: "000001",
        paymentId: `${created.orderId}-payment`,
        paymentMethod: "QRIS",
        cashierName: "Budi Kasir",
        order: { orderId: created.orderId, status: "PAID" }
      }
    });
    const demoState = JSON.parse(localStorage.getItem("restaurant_demo_state") ?? "null") as {
      receipts: Array<{ receiptId: string }>;
    };
    expect(demoState.receipts).toHaveLength(1);

    const tablesResponse = await fetch(`${apiUrl}/tables`, {
      headers: { Authorization: "Bearer mock-token-u-admin" }
    });
    const tables = await tablesResponse.json() as Array<{ tableId: string; status: string }>;
    expect(tables.find((table) => table.tableId === "t-1")?.status).toBe("AVAILABLE");
  });

  it("rejects skipping order status transitions", async () => {
    const response = await fetch(`${apiUrl}/orders/o-1002/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer mock-token-u-chef"
      },
      body: JSON.stringify({ status: "IN_PROGRESS" })
    });
    expect(response.status).toBe(400);
  });

  it("creates local staff accounts without exposing passwords and permits their login", async () => {
    const createResponse = await fetch(`${apiUrl}/users`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer mock-token-u-admin"
      },
      body: JSON.stringify({
        name: "Dina Waiter",
        email: "dina@restaurant.id",
        password: "dinaPass123",
        role: "WAITER"
      })
    });
    expect(createResponse.status).toBe(201);
    const created = await createResponse.json() as { userId: string; email: string; password?: string };
    expect(created.email).toBe("dina@restaurant.id");
    expect(created.password).toBeUndefined();

    const loginResponse = await fetch(`${apiUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "dina@restaurant.id", password: "dinaPass123" })
    });
    expect(loginResponse.status).toBe(200);
    const session = await loginResponse.json() as { token: string; user: { userId: string; role: string } };
    expect(session.user).toMatchObject({ userId: created.userId, role: "WAITER" });

    const meResponse = await fetch(`${apiUrl}/me`, {
      headers: { Authorization: `Bearer ${session.token}` }
    });
    expect(await meResponse.json()).toMatchObject({ user: session.user });
  });
});
