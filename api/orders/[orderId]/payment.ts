import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError, throwIfRpcError } from "../../../backend/api.js";
import { requireUser } from "../../../backend/auth.js";
import { orderSelect, toRestaurantOrder } from "../../../backend/restaurant.js";
import { getSupabase } from "../../../backend/supabase.js";

export default async function payOrder(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["POST"]);
    const user = await requireUser(request, ["ADMIN", "CASHIER"]);
    const orderId = z.string().uuid().safeParse(request.query.orderId);
    const input = z.object({
      method: z.enum(["CASH", "QRIS", "DEBIT", "CREDIT"])
    }).safeParse(request.body);
    if (!orderId.success || !input.success) throw new ApiError(400, "Invalid payment data");

    const supabase = getSupabase();
    const { data: paymentData, error: paymentError } = await supabase.rpc("record_restaurant_payment", {
      p_order_id: orderId.data,
      p_cashier_id: user.userId,
      p_method: input.data.method
    });
    throwIfRpcError(paymentError);
    const paymentId = z.string().uuid().safeParse(paymentData);
    if (!paymentId.success) throw new ApiError(500, "Payment record was not returned");
    const { data: receiptData, error: receiptError } = await supabase
      .from("restaurant_receipts")
      .select("id, issued_at")
      .eq("payment_id", paymentId.data)
      .single();
    throwIfDatabaseError(receiptError);
    if (!receiptData) throw new ApiError(500, "Receipt was not generated");
    const { data: orderData, error: orderError } = await supabase
      .from("restaurant_orders")
      .select(orderSelect)
      .eq("id", orderId.data)
      .single();
    throwIfDatabaseError(orderError);
    const order = toRestaurantOrder(orderData);
    response.status(200).json({
      order,
      receipt: {
        receiptId: String(receiptData.id),
        paymentId: paymentId.data,
        issuedAt: receiptData.issued_at,
        paymentMethod: input.data.method,
        cashierName: user.name,
        order
      }
    });
  });
}
