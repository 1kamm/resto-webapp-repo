import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../backend/api.js";
import { createSessionToken, toPublicUser, verifyPassword } from "../../backend/auth.js";
import { getSupabase } from "../../backend/supabase.js";

const credentialsSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128)
});

export default async function login(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["POST"]);
    const credentials = credentialsSchema.safeParse(request.body);
    if (!credentials.success) throw new ApiError(400, "Email or password format is invalid");

    const { data, error } = await getSupabase()
      .from("staff_users")
      .select("id, name, email, password_hash, role, is_active, archived_at")
      .eq("email", credentials.data.email.trim().toLowerCase())
      .maybeSingle();
    throwIfDatabaseError(error);
    if (!data || !data.is_active || data.archived_at ||
        !(await verifyPassword(credentials.data.password, data.password_hash))) {
      throw new ApiError(401, "The email or password is incorrect.");
    }

    const user = toPublicUser(data);
    const session = await createSessionToken(user);
    const { error: sessionError } = await getSupabase()
      .from("staff_sessions")
      .insert({
        id: session.sessionId,
        user_id: user.userId,
        expires_at: session.expiresAt
      });
    throwIfDatabaseError(sessionError);
    response.status(200).json({ token: session.token, user });
  });
}
