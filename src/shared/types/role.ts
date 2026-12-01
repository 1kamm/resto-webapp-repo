export type UserRole = "ADMIN" | "WAITER" | "CHEF" | "CASHIER";

export const UserRole = {
  ADMIN: "ADMIN",
  WAITER: "WAITER",
  CHEF: "CHEF",
  CASHIER: "CASHIER"
} as const;
