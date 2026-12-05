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

export default async function users(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["GET", "POST"]);
    await requireUser(request, ["ADMIN"]);
    const supabase = getSupabase();

    if (request.method === "GET") {
      const { data, error } = await supabase
        .from("staff_users")
        .select("id, name, email, role, is_active")
        .order("created_at");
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
      .select("id, name, email, role, is_active")
      .maybeSingle();
    if (error?.code === "23505") throw new ApiError(409, "Email is already in use");
    throwIfDatabaseError(error);
    if (!data) throw new Error("Created account was not returned by the database");
    response.status(201).json(toPublicUser(data));
  });
}
