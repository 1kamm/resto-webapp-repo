import { z } from "zod";
import { api } from "../../../shared/api/axios";
import type { User } from "../../../shared/types/domain";

const userSchema = z.object({
  userId: z.string(),
  name: z.string(),
  email: z.string().email(),
  role: z.enum(["ADMIN", "WAITER", "CHEF", "CASHIER"]),
  isActive: z.boolean(),
  isArchived: z.boolean()
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

export type LoginInput = z.infer<typeof loginSchema>;

export async function login(input: LoginInput): Promise<{ token: string; user: User }> {
  const response = await api.post<{ token: string; user: unknown }>("/auth/login", input);
  return { token: response.data.token, user: userSchema.parse(response.data.user) };
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

export async function getMe(): Promise<User> {
  const response = await api.get<{ user: unknown }>("/me");
  return userSchema.parse(response.data.user);
}
