import type { OrderStatus } from "../types/domain";

export function isActiveOrder(status: OrderStatus): boolean {
  return status !== "PAID" && status !== "CANCELLED";
}
