import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../backend/api.js";
import { requireUser } from "../../backend/auth.js";
import { getSupabase } from "../../backend/supabase.js";

const updateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  price: z.number().nonnegative().optional(),
  isAvailable: z.boolean().optional(),
  isActive: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0);

export default async function updateMenuItem(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["PATCH", "DELETE"]);
    await requireUser(request, ["ADMIN"]);
    const itemId = z.string().uuid().safeParse(request.query.itemId);
    if (!itemId.success) throw new ApiError(400, "Invalid menu item id");

    const update: Record<string, string | number | boolean> = {};
    if (request.method === "DELETE") {
      update.is_active = false;
    } else {
      const input = updateSchema.safeParse(request.body);
      if (!input.success) throw new ApiError(400, "Invalid menu item update");
      if (input.data.name !== undefined) update.name = input.data.name;
      if (input.data.category !== undefined) update.category = input.data.category;
      if (input.data.price !== undefined) update.price = input.data.price;
      if (input.data.isAvailable !== undefined) update.is_available = input.data.isAvailable;
      if (input.data.isActive !== undefined) update.is_active = input.data.isActive;
    }

    const { data, error } = await getSupabase()
      .from("menu_items")
      .update(update)
      .eq("id", itemId.data)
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
