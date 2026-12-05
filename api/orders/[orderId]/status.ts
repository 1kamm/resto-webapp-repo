import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError, throwIfRpcError } from "../../../backend/api.js";
import { requireUser } from "../../../backend/auth.js";
import { getOrder, orderSelect, toRestaurantOrder } from "../../../backend/restaurant.js";
import { getSupabase } from "../../../backend/supabase.js";

export default async function updateOrderStatus(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["PATCH"]);
    const user = await requireUser(request);
    const orderId = z.string().uuid().safeParse(request.query.orderId);
    const input = z.discriminatedUnion("status", [
      z.object({ status: z.enum(["IN_PROGRESS", "READY", "SERVED"]) }),
      z.object({
        status: z.literal("CANCELLED"),
        reason: z.string().trim().min(1).max(500)
      })
    ]).safeParse(request.body);
    if (!orderId.success || !input.success) throw new ApiError(400, "Invalid order status update");

    const supabase = getSupabase();
    if (input.data.status === "CANCELLED") {
      if (user.role !== "ADMIN" && user.role !== "WAITER") {
        throw new ApiError(403, "Only admins or waiters can cancel orders");
      }
      const { error } = await supabase.rpc("cancel_restaurant_order", {
        p_order_id: orderId.data,
        p_actor_id: user.userId,
        p_reason: input.data.reason
      });
      throwIfRpcError(error);
    } else {
      if (user.role === "CHEF" && !["IN_PROGRESS", "READY"].includes(input.data.status)) {
        throw new ApiError(403, "Chef accounts can only update kitchen status");
      }
      if (user.role === "WAITER" && input.data.status !== "SERVED") {
        throw new ApiError(403, "Waiter accounts can only mark orders served");
      }
      if (!["ADMIN", "CHEF", "WAITER"].includes(user.role)) {
        throw new ApiError(403, "This account cannot update order status");
      }
      if (user.role === "WAITER") {
        const currentOrder = await getOrder(orderId.data);
        if (!currentOrder || currentOrder.waiterId !== user.userId) {
          throw new ApiError(403, "This order belongs to another waiter");
        }
      }

      const { error } = await supabase.rpc("advance_restaurant_order", {
        p_order_id: orderId.data,
        p_next_status: input.data.status
      });
      throwIfRpcError(error);
    }

    const { data, error: orderError } = await supabase
      .from("restaurant_orders")
      .select(orderSelect)
      .eq("id", orderId.data)
      .single();
    throwIfDatabaseError(orderError);
    response.status(200).json(toRestaurantOrder(data));
  });
}
