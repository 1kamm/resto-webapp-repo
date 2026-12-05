import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../backend/api.js";
import { requireUser } from "../../backend/auth.js";
import { getSupabase } from "../../backend/supabase.js";

const paymentSchema = z.object({
  method: z.enum(["CASH", "QRIS", "DEBIT", "CREDIT"]),
  amount: z.coerce.number()
});

export default async function salesReport(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["GET"]);
    await requireUser(request, ["ADMIN"]);
    const query = z.object({
      from: z.string().datetime().optional(),
      to: z.string().datetime().optional()
    }).safeParse(request.query);
    if (!query.success) throw new ApiError(400, "Invalid report date range");

    let ordersQuery = getSupabase()
      .from("restaurant_orders")
      .select("id, total_amount, restaurant_payments(method, amount), restaurant_order_items(item_name, quantity)")
      .eq("status", "PAID");
    if (query.data.from) ordersQuery = ordersQuery.gte("order_date", query.data.from);
    if (query.data.to) ordersQuery = ordersQuery.lte("order_date", query.data.to);
    const { data, error } = await ordersQuery;
    throwIfDatabaseError(error);

    const paymentMethods: Record<string, number> = { CASH: 0, QRIS: 0, DEBIT: 0, CREDIT: 0 };
    const bestSelling = new Map<string, number>();
    let total = 0;
    for (const order of data ?? []) {
      total += Number(order.total_amount);
      const payment = paymentSchema.parse(order.restaurant_payments?.[0]);
      paymentMethods[payment.method] = (paymentMethods[payment.method] ?? 0) + payment.amount;
      for (const item of order.restaurant_order_items ?? []) {
        bestSelling.set(item.item_name, (bestSelling.get(item.item_name) ?? 0) + item.quantity);
      }
    }

    response.status(200).json({
      total,
      orderCount: data?.length ?? 0,
      paymentMethods,
      bestSelling: Array.from(bestSelling, ([name, quantity]) => ({ name, quantity }))
        .sort((left, right) => right.quantity - left.quantity)
    });
  });
}
