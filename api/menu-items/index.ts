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

const updateMenuItemSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  price: z.number().nonnegative().optional(),
  isAvailable: z.boolean().optional(),
  isActive: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0);

export default async function menuItems(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    if (request.query.itemId !== undefined) {
      const itemId = z.string().uuid().safeParse(request.query.itemId);
      if (!itemId.success) throw new ApiError(400, "Invalid menu item id");

      if (request.query.action === "availability") {
        requireMethod(request, response, ["PATCH"]);
        await requireUser(request, ["ADMIN", "CHEF"]);
        const input = z.object({ isAvailable: z.boolean() }).safeParse(request.body);
        if (!input.success) throw new ApiError(400, "Invalid menu availability update");

        const { data, error } = await getSupabase()
          .from("menu_items")
          .update({ is_available: input.data.isAvailable })
          .eq("id", itemId.data)
          .eq("is_active", true)
          .select("id, name, category, price, is_available, is_active")
          .maybeSingle();
        throwIfDatabaseError(error);
        if (!data) throw new ApiError(404, "Menu item not found");
        response.status(200).json(toMenuItem(data));
        return;
      }

      requireMethod(request, response, ["PATCH", "DELETE"]);
      await requireUser(request, ["ADMIN"]);
      const update: Record<string, string | number | boolean> = {};
      if (request.method === "DELETE") {
        update.is_active = false;
      } else {
        const input = updateMenuItemSchema.safeParse(request.body);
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
      response.status(200).json(toMenuItem(data));
      return;
    }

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
