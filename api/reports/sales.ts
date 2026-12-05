import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../backend/api.js";
import { requireUser } from "../../backend/auth.js";
import { buildSalesReport } from "../../backend/salesReport.js";
import { getSupabase } from "../../backend/supabase.js";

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

    response.status(200).json(buildSalesReport(data ?? []));
  });
}
