import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError, throwIfRpcError } from "../../backend/api.js";
import { requireUser } from "../../backend/auth.js";
import { orderSelect, toRestaurantOrder } from "../../backend/restaurant.js";
import { getSupabase } from "../../backend/supabase.js";

export default async function orders(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["GET", "POST"]);
    const user = await requireUser(request);
    const supabase = getSupabase();

    if (request.method === "GET") {
      let query = supabase.from("restaurant_orders").select(orderSelect).order("order_date", { ascending: false });
      if (user.role === "WAITER") query = query.eq("waiter_id", user.userId);
      if (user.role === "CHEF") query = query.in("status", ["PENDING", "IN_PROGRESS"]);
      if (user.role === "CASHIER") query = query.eq("status", "SERVED");
      if (typeof request.query.status === "string") query = query.eq("status", request.query.status);
      if (typeof request.query.tableId === "string") query = query.eq("table_id", request.query.tableId);
      const { data, error } = await query;
      throwIfDatabaseError(error);
      response.status(200).json((data ?? []).map(toRestaurantOrder));
      return;
    }

    if (user.role !== "WAITER" && user.role !== "ADMIN") {
      throw new ApiError(403, "Only waiters can create orders");
    }
    const input = z.object({
      tableId: z.string().uuid(),
      items: z.array(z.object({
        itemId: z.string().uuid(),
        quantity: z.number().int().positive().max(99)
      })).min(1).max(50)
    }).safeParse(request.body);
    if (!input.success) throw new ApiError(400, "Invalid order data");

    const quantities = new Map<string, number>();
    for (const item of input.data.items) {
      quantities.set(item.itemId, (quantities.get(item.itemId) ?? 0) + item.quantity);
    }
    const { data: orderId, error } = await supabase.rpc("create_restaurant_order", {
      p_table_id: input.data.tableId,
      p_waiter_id: user.userId,
      p_items: Array.from(quantities, ([item_id, quantity]) => ({ item_id, quantity }))
    });
    throwIfRpcError(error);
    const order = await supabase
      .from("restaurant_orders")
      .select(orderSelect)
      .eq("id", orderId)
      .single();
    throwIfDatabaseError(order.error);
    response.status(201).json(toRestaurantOrder(order.data));
  });
}
