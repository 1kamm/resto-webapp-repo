import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod } from "../../backend/api.js";
import { requireUser } from "../../backend/auth.js";
import { getOrder } from "../../backend/restaurant.js";

export default async function orderDetails(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["GET"]);
    const user = await requireUser(request);
    const orderId = z.string().uuid().safeParse(request.query.orderId);
    if (!orderId.success) throw new ApiError(400, "Invalid order id");

    const order = await getOrder(orderId.data);
    if (!order) throw new ApiError(404, "Order not found");
    if (user.role === "WAITER" && order.waiterId !== user.userId) {
      throw new ApiError(403, "This order belongs to another waiter");
    }
    if (user.role === "CHEF" && !["PENDING", "IN_PROGRESS"].includes(order.status)) {
      throw new ApiError(403, "This order is not in the kitchen queue");
    }
    if (user.role === "CASHIER" && order.status !== "SERVED") {
      throw new ApiError(403, "This order is not ready for payment");
    }
    response.status(200).json(order);
  });
}
