import { describe, expect, it } from "vitest";
import { toRestaurantOrder } from "./restaurant.js";

const orderRow = (payments: unknown) => ({
  id: "11111111-1111-4111-8111-111111111111",
  table_id: "22222222-2222-4222-8222-222222222222",
  waiter_id: "33333333-3333-4333-8333-333333333333",
  order_date: "2026-12-05T00:00:00.000Z",
  status: "PENDING",
  total_amount: 0,
  table: { table_number: 3 },
  items: [],
  payments
});

describe("toRestaurantOrder", () => {
  it("accepts an order with no related payment", () => {
    const order = toRestaurantOrder(orderRow(null));

    expect(order.paymentMethod).toBeUndefined();
  });

  it("reads a one-to-one payment relation", () => {
    const order = toRestaurantOrder(orderRow({ method: "CASH" }));

    expect(order.paymentMethod).toBe("CASH");
  });

  it("continues to read payment arrays", () => {
    const order = toRestaurantOrder(orderRow([{ method: "QRIS" }]));

    expect(order.paymentMethod).toBe("QRIS");
  });

  it("preserves the cancellation reason on returned orders", () => {
    const order = toRestaurantOrder({
      ...orderRow(null),
      cancellation_reason: "Customer changed their mind"
    });

    expect(order.cancellationReason).toBe("Customer changed their mind");
  });
});
