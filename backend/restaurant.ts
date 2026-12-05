import { z } from "zod";
import type { RestaurantOrder } from "../src/shared/types/domain.js";
import { throwIfDatabaseError } from "./api.js";
import { getSupabase } from "./supabase.js";

const orderRowSchema = z.object({
  id: z.string().uuid(),
  table_id: z.string().uuid(),
  waiter_id: z.string().uuid(),
  order_date: z.string(),
  status: z.enum(["PENDING", "IN_PROGRESS", "READY", "SERVED", "PAID", "CANCELLED"]),
  total_amount: z.coerce.number(),
  cancellation_reason: z.string().nullable().optional(),
  table: z.object({ table_number: z.number() }).nullable(),
  items: z.array(z.object({
    menu_item_id: z.string().uuid().nullable(),
    item_name: z.string(),
    quantity: z.number(),
    unit_price: z.coerce.number()
  })),
  payments: z.union([
    z.array(z.object({
      method: z.enum(["CASH", "QRIS", "DEBIT", "CREDIT"])
    })),
    z.object({
      method: z.enum(["CASH", "QRIS", "DEBIT", "CREDIT"])
    })
  ]).nullish()
});

export const orderSelect = [
  "id",
  "table_id",
  "waiter_id",
  "order_date",
  "status",
  "total_amount",
  "cancellation_reason",
  "table:restaurant_tables!restaurant_orders_table_id_fkey(table_number)",
  "items:restaurant_order_items(menu_item_id,item_name,quantity,unit_price)",
  "payments:restaurant_payments(method)"
].join(",");

export function toRestaurantOrder(value: unknown): RestaurantOrder {
  const row = orderRowSchema.parse(value);
  return {
    orderId: row.id,
    tableId: row.table_id,
    waiterId: row.waiter_id,
    customerName: `Meja ${row.table?.table_number ?? "?"}`,
    orderDate: row.order_date,
    status: row.status,
    totalAmount: row.total_amount,
    cancellationReason: row.cancellation_reason ?? undefined,
    items: row.items.map((item) => ({
      itemId: item.menu_item_id ?? item.item_name,
      name: item.item_name,
      quantity: item.quantity,
      unitPrice: item.unit_price
    })),
    paymentMethod: Array.isArray(row.payments)
      ? row.payments[0]?.method
      : row.payments?.method
  };
}

export async function getOrder(orderId: string): Promise<RestaurantOrder | null> {
  const { data, error } = await getSupabase()
    .from("restaurant_orders")
    .select(orderSelect)
    .eq("id", orderId)
    .maybeSingle();
  throwIfDatabaseError(error);
  return data ? toRestaurantOrder(data) : null;
}
