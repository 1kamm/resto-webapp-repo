import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../backend/api.js";
import { requireUser } from "../../backend/auth.js";
import { getSupabase } from "../../backend/supabase.js";

const menuRowSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  category: z.string(),
  price: z.coerce.number(),
  is_available: z.boolean(),
  is_active: z.boolean()
});

function toMenuItem(row: unknown) {
  const item = menuRowSchema.parse(row);
  return {
    itemId: item.id,
    name: item.name,
    category: item.category,
    price: item.price,
    isAvailable: item.is_available,
    isActive: item.is_active
  };
}

const newMenuItemSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(60),
  price: z.number().nonnegative(),
  isAvailable: z.boolean().default(true)
});

export default async function menuItems(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["GET", "POST"]);
    await requireUser(request, request.method === "POST"
      ? ["ADMIN"]
      : ["ADMIN", "WAITER", "CHEF", "CASHIER"]);
    const supabase = getSupabase();

    if (request.method === "GET") {
      const { data, error } = await supabase
        .from("menu_items")
        .select("id, name, category, price, is_available, is_active")
        .eq("is_active", true)
        .order("category")
        .order("name");
      throwIfDatabaseError(error);
      response.status(200).json((data ?? []).map(toMenuItem));
      return;
    }

    const input = newMenuItemSchema.safeParse(request.body);
    if (!input.success) throw new ApiError(400, "Invalid menu item data");
    const { data, error } = await supabase
      .from("menu_items")
      .insert({
        name: input.data.name,
        category: input.data.category,
        price: input.data.price,
        is_available: input.data.isAvailable
      })
      .select("id, name, category, price, is_available, is_active")
      .single();
    throwIfDatabaseError(error);
    response.status(201).json(toMenuItem(data));
  });
}
