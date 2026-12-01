export type UserRole = "ADMIN" | "WAITER" | "CHEF" | "CASHIER";
export type OrderStatus = "PENDING" | "IN_PROGRESS" | "READY" | "SERVED" | "PAID" | "CANCELLED";
export type TableStatus = "AVAILABLE" | "OCCUPIED" | "INACTIVE";
export type PaymentMethod = "CASH" | "QRIS" | "DEBIT" | "CREDIT";

export interface User {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}
