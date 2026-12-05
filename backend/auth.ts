import type { VercelRequest } from "@vercel/node";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import type { User, UserRole } from "../src/shared/types/domain.js";
import { ApiError, throwIfDatabaseError } from "./api.js";
import { getSupabase } from "./supabase.js";

const userRoleSchema = z.enum(["ADMIN", "WAITER", "CHEF", "CASHIER"]);

interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  archived_at?: string | null;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new ApiError(503, "JWT_SECRET must be configured with at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export function toPublicUser(row: StaffRow): User {
  return {
    userId: row.id,
    name: row.name,
    email: row.email,
    role: userRoleSchema.parse(row.role),
    isActive: row.is_active,
    isArchived: row.archived_at != null
  };
}

export async function createSessionToken(user: User): Promise<{
  token: string;
  sessionId: string;
  expiresAt: string;
}> {
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("restaurant-staff")
    .setAudience("restaurant-staff-web")
    .setSubject(user.userId)
    .setJti(sessionId)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getJwtSecret());
  return { token, sessionId, expiresAt };
}

export async function requireUser(
  request: VercelRequest,
  allowedRoles?: UserRole[]
): Promise<User> {
  const authorization = request.headers.authorization;
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) throw new ApiError(401, "Authentication required");

  const secret = getJwtSecret();
  let subject: string;
  let sessionId: string;
  try {
    const { payload } = await jwtVerify(token, secret, {
      issuer: "restaurant-staff",
      audience: "restaurant-staff-web"
    });
    if (!payload.sub || !payload.jti) throw new ApiError(401, "Invalid session");
    subject = payload.sub;
    sessionId = payload.jti;
  } catch {
    throw new ApiError(401, "Invalid or expired session");
  }

  const supabase = getSupabase();
  const { data: session, error: sessionError } = await supabase
    .from("staff_sessions")
    .select("id")
    .eq("id", sessionId)
    .eq("user_id", subject)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  throwIfDatabaseError(sessionError);
  if (!session) throw new ApiError(401, "Session has expired or been revoked");

  const { data, error } = await supabase
    .from("staff_users")
    .select("id, name, email, role, is_active, archived_at")
    .eq("id", subject)
    .maybeSingle();
  throwIfDatabaseError(error);
  if (!data || !data.is_active || data.archived_at) throw new ApiError(401, "Account is inactive");

  const user = toPublicUser(data);
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new ApiError(403, "This account cannot access this operation");
  }
  return user;
}

export async function revokeSession(request: VercelRequest): Promise<void> {
  const user = await requireUser(request);
  const token = request.headers.authorization?.slice(7);
  if (!token) throw new ApiError(401, "Authentication required");
  const { payload } = await jwtVerify(token, getJwtSecret(), {
    issuer: "restaurant-staff",
    audience: "restaurant-staff-web"
  });
  if (!payload.jti) throw new ApiError(401, "Invalid session");
  const { error } = await getSupabase()
    .from("staff_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", payload.jti)
    .eq("user_id", user.userId)
    .is("revoked_at", null);
  throwIfDatabaseError(error);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}
