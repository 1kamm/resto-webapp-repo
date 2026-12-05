import type { OrderStatus } from "../types/domain";

export function isActiveOrder(status: OrderStatus): boolean {
  return status !== "PAID" && status !== "CANCELLED";
}

export function isCancellableOrder(status: OrderStatus): boolean {
  return status === "PENDING" || status === "IN_PROGRESS" || status === "READY";
}
