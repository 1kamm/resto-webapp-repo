import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../backend/api.js";
import { hashPassword, requireUser, toPublicUser } from "../../backend/auth.js";
import { getSupabase } from "../../backend/supabase.js";

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  role: z.enum(["ADMIN", "WAITER", "CHEF", "CASHIER"])
});

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().email().max(254).optional(),
  password: z.string().min(8).max(128).optional(),
  role: z.enum(["ADMIN", "WAITER", "CHEF", "CASHIER"]).optional(),
  isActive: z.boolean().optional(),
  isArchived: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0)
  .refine((value) => value.isArchived === undefined || Object.keys(value).length === 1);

export default async function users(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    if (request.query.userId !== undefined) {
      requireMethod(request, response, ["PATCH"]);
      const actor = await requireUser(request, ["ADMIN"]);
      const userId = z.string().uuid().safeParse(request.query.userId);
      const input = updateUserSchema.safeParse(request.body);
      if (!userId.success || !input.success) throw new ApiError(400, "Invalid staff account update");
      if (userId.data === actor.userId &&
          (input.data.isActive === false || input.data.isArchived === true)) {
        throw new ApiError(400, "You cannot deactivate or archive your own account");
      }

      if (input.data.isActive === false || input.data.isArchived === true ||
          input.data.role && input.data.role !== "ADMIN") {
        const supabase = getSupabase();
        const { data: target, error: targetError } = await supabase
          .from("staff_users")
          .select("role, is_active, archived_at")
          .eq("id", userId.data)
          .maybeSingle();
        throwIfDatabaseError(targetError);
        if (!target) throw new ApiError(404, "Staff account not found");
        if (target.archived_at && input.data.isArchived !== false) {
          throw new ApiError(409, "Restore the archived account before changing it");
        }
        if (target.role === "ADMIN" && target.is_active &&
            (input.data.isActive === false || input.data.isArchived === true || input.data.role !== undefined)) {
          const { count, error: countError } = await supabase
            .from("staff_users")
            .select("id", { count: "exact", head: true })
            .eq("role", "ADMIN")
            .eq("is_active", true);
          throwIfDatabaseError(countError);
          if ((count ?? 0) <= 1) throw new ApiError(409, "At least one active admin account must remain");
        }
      }

      const update: Record<string, string | boolean | null> = {};
      if (input.data.name !== undefined) update.name = input.data.name;
      if (input.data.email !== undefined) update.email = input.data.email.trim().toLowerCase();
      if (input.data.role !== undefined) update.role = input.data.role;
      if (input.data.isActive !== undefined) update.is_active = input.data.isActive;
      if (input.data.isArchived === true) {
        update.is_active = false;
        update.archived_at = new Date().toISOString();
      } else if (input.data.isArchived === false) {
        update.archived_at = null;
      }
      if (input.data.password !== undefined) update.password_hash = await hashPassword(input.data.password);

      const { data, error } = await getSupabase()
        .from("staff_users")
        .update(update)
        .eq("id", userId.data)
        .select("id, name, email, role, is_active, archived_at")
        .maybeSingle();
      if (error?.code === "23505") throw new ApiError(409, "Email is already in use");
      throwIfDatabaseError(error);
      if (!data) throw new ApiError(404, "Staff account not found");
      if (input.data.isArchived === true) {
        const { error: sessionError } = await getSupabase()
          .from("staff_sessions")
          .update({ revoked_at: new Date().toISOString() })
          .eq("user_id", userId.data)
          .is("revoked_at", null);
        throwIfDatabaseError(sessionError);
      }
      response.status(200).json(toPublicUser(data));
      return;
    }

    requireMethod(request, response, ["GET", "POST"]);
    await requireUser(request, ["ADMIN"]);
    const supabase = getSupabase();

    if (request.method === "GET") {
      const includeArchived = request.query.includeArchived;
      if (includeArchived !== undefined && includeArchived !== "true" && includeArchived !== "false") {
        throw new ApiError(400, "Invalid staff account filter");
      }
      let staffQuery = supabase
        .from("staff_users")
        .select("id, name, email, role, is_active, archived_at")
        .order("created_at");
      if (includeArchived !== "true") staffQuery = staffQuery.is("archived_at", null);
      const { data, error } = await staffQuery;
      throwIfDatabaseError(error);
      response.status(200).json((data ?? []).map(toPublicUser));
      return;
    }

    const input = createUserSchema.safeParse(request.body);
    if (!input.success) throw new ApiError(400, "Invalid staff account data");
    const { data, error } = await supabase
      .from("staff_users")
      .insert({
        name: input.data.name,
        email: input.data.email.trim().toLowerCase(),
        password_hash: await hashPassword(input.data.password),
        role: input.data.role
      })
      .select("id, name, email, role, is_active, archived_at")
      .maybeSingle();
    if (error?.code === "23505") throw new ApiError(409, "Email is already in use");
    throwIfDatabaseError(error);
    if (!data) throw new Error("Created account was not returned by the database");
    response.status(201).json(toPublicUser(data));
  });
}
