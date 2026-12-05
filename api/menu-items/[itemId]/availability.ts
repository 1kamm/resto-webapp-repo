import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../../backend/api.js";
import { requireUser } from "../../../backend/auth.js";
import { getSupabase } from "../../../backend/supabase.js";

export default async function updateAvailability(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["PATCH"]);
    await requireUser(request, ["ADMIN", "CHEF"]);
    const itemId = z.string().uuid().safeParse(request.query.itemId);
    const input = z.object({ isAvailable: z.boolean() }).safeParse(request.body);
    if (!itemId.success || !input.success) throw new ApiError(400, "Invalid menu availability update");

    const { data, error } = await getSupabase()
      .from("menu_items")
      .update({ is_available: input.data.isAvailable })
      .eq("id", itemId.data)
      .eq("is_active", true)
      .select("id, name, category, price, is_available, is_active")
      .maybeSingle();
    throwIfDatabaseError(error);
    if (!data) throw new ApiError(404, "Menu item not found");
    response.status(200).json({
      itemId: data.id,
      name: data.name,
      category: data.category,
      price: Number(data.price),
      isAvailable: data.is_available,
      isActive: data.is_active
    });
  });
}
