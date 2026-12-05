import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../backend/api.js";
import { hashPassword, requireUser, toPublicUser } from "../../backend/auth.js";
import { getSupabase } from "../../backend/supabase.js";

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().email().max(254).optional(),
  password: z.string().min(8).max(128).optional(),
  role: z.enum(["ADMIN", "WAITER", "CHEF", "CASHIER"]).optional(),
  isActive: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0);

export default async function updateUser(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["PATCH"]);
    const actor = await requireUser(request, ["ADMIN"]);
    const userId = z.string().uuid().safeParse(request.query.userId);
    const input = updateUserSchema.safeParse(request.body);
    if (!userId.success || !input.success) throw new ApiError(400, "Invalid staff account update");
    if (userId.data === actor.userId && input.data.isActive === false) {
      throw new ApiError(400, "You cannot deactivate your own account");
    }

    if (input.data.isActive === false || input.data.role && input.data.role !== "ADMIN") {
      const supabase = getSupabase();
      const { data: target, error: targetError } = await supabase
        .from("staff_users")
        .select("role, is_active")
        .eq("id", userId.data)
        .maybeSingle();
      throwIfDatabaseError(targetError);
      if (!target) throw new ApiError(404, "Staff account not found");
      if (target.role === "ADMIN" && target.is_active &&
          (input.data.isActive === false || input.data.role !== undefined)) {
        const { count, error: countError } = await supabase
          .from("staff_users")
          .select("id", { count: "exact", head: true })
          .eq("role", "ADMIN")
          .eq("is_active", true);
        throwIfDatabaseError(countError);
        if ((count ?? 0) <= 1) throw new ApiError(409, "At least one active admin account must remain");
      }
    }

    const update: Record<string, string | boolean> = {};
    if (input.data.name !== undefined) update.name = input.data.name;
    if (input.data.email !== undefined) update.email = input.data.email.trim().toLowerCase();
    if (input.data.role !== undefined) update.role = input.data.role;
    if (input.data.isActive !== undefined) update.is_active = input.data.isActive;
    if (input.data.password !== undefined) update.password_hash = await hashPassword(input.data.password);

    const { data, error } = await getSupabase()
      .from("staff_users")
      .update(update)
      .eq("id", userId.data)
      .select("id, name, email, role, is_active")
      .maybeSingle();
    if (error?.code === "23505") throw new ApiError(409, "Email is already in use");
    throwIfDatabaseError(error);
    if (!data) throw new ApiError(404, "Staff account not found");
    response.status(200).json(toPublicUser(data));
  });
}
