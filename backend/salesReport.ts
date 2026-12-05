import { z } from "zod";
import type { PaymentMethod, SalesReport } from "../src/shared/types/domain.js";

const paymentSchema = z.object({
  method: z.enum(["CASH", "QRIS", "DEBIT", "CREDIT"]),
  amount: z.coerce.number().finite().nonnegative()
});

const salesOrderSchema = z.object({
  total_amount: z.coerce.number().finite().nonnegative(),
  restaurant_payments: z.union([paymentSchema, z.array(paymentSchema)]).nullish(),
  restaurant_order_items: z.array(z.object({
    item_name: z.string(),
    quantity: z.number().int().positive()
  })).nullish()
});

export function buildSalesReport(orders: unknown[]): SalesReport {
  const paymentMethods: Record<PaymentMethod, number> = {
    CASH: 0,
    QRIS: 0,
    DEBIT: 0,
    CREDIT: 0
  };
  const bestSelling = new Map<string, number>();
  let total = 0;

  for (const value of orders) {
    const order = salesOrderSchema.parse(value);
    total += order.total_amount;

    const payment = Array.isArray(order.restaurant_payments)
      ? order.restaurant_payments[0]
      : order.restaurant_payments;
    const validPayment = paymentSchema.parse(payment);
    paymentMethods[validPayment.method] += validPayment.amount;

    for (const item of order.restaurant_order_items ?? []) {
      bestSelling.set(item.item_name, (bestSelling.get(item.item_name) ?? 0) + item.quantity);
    }
  }

  return {
    total,
    orderCount: orders.length,
    paymentMethods,
    bestSelling: Array.from(bestSelling, ([name, quantity]) => ({ name, quantity }))
      .sort((left, right) => right.quantity - left.quantity)
  };
}
