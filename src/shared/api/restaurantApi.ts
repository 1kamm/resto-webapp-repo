import { api } from "./axios";
import type {
  MenuItem,
  OrderStatus,
  PaymentMethod,
  PaymentResult,
  RestaurantOrder,
  RestaurantTable,
  SalesReport,
  User,
  UserRole
} from "../types/domain";

export async function getTables(): Promise<RestaurantTable[]> {
  const response = await api.get<RestaurantTable[]>("/tables");
  return response.data;
}

export async function getMenuItems(): Promise<MenuItem[]> {
  const response = await api.get<MenuItem[]>("/menu-items");
  return response.data;
}

export async function getOrders(): Promise<RestaurantOrder[]> {
  const response = await api.get<RestaurantOrder[]>("/orders");
  return response.data;
}

export async function createOrder(input: {
  tableId: string;
  items: Array<{ itemId: string; quantity: number }>;
}): Promise<RestaurantOrder> {
  const response = await api.post<RestaurantOrder>("/orders", input);
  return response.data;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
): Promise<RestaurantOrder> {
  const response = await api.patch<RestaurantOrder>(`/orders/${orderId}/status`, { status });
  return response.data;
}

export async function cancelOrder(orderId: string, reason: string): Promise<RestaurantOrder> {
  const response = await api.patch<RestaurantOrder>(`/orders/${orderId}/status`, {
    status: "CANCELLED",
    reason
  });
  return response.data;
}

export async function payOrder(
  orderId: string,
  method: PaymentMethod
): Promise<PaymentResult> {
  const response = await api.post<PaymentResult>(`/orders/${orderId}/payment`, { method });
  return response.data;
}

export async function createMenuItem(input: {
  name: string;
  category: string;
  price: number;
  isAvailable: boolean;
}): Promise<MenuItem> {
  const response = await api.post<MenuItem>("/menu-items", input);
  return response.data;
}

export async function updateMenuItem(
  itemId: string,
  input: Partial<Pick<MenuItem, "name" | "category" | "price" | "isAvailable" | "isActive">>
): Promise<MenuItem> {
  const response = await api.patch<MenuItem>(`/menu-items/${itemId}`, input);
  return response.data;
}

export async function setMenuAvailability(itemId: string, isAvailable: boolean): Promise<MenuItem> {
  const response = await api.patch<MenuItem>(`/menu-items/${itemId}/availability`, { isAvailable });
  return response.data;
}

export async function createTable(input: { number: number; capacity: number }): Promise<RestaurantTable> {
  const response = await api.post<RestaurantTable>("/tables", input);
  return response.data;
}

export async function updateTable(
  tableId: string,
  input: Partial<Pick<RestaurantTable, "number" | "capacity" | "status">>
): Promise<RestaurantTable> {
  const response = await api.patch<RestaurantTable>(`/tables/${tableId}`, input);
  return response.data;
}

export async function getStaff(includeArchived = false): Promise<User[]> {
  const response = await api.get<User[]>("/users", {
    params: includeArchived ? { includeArchived: "true" } : undefined
  });
  return response.data;
}

export async function createStaff(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<User> {
  const response = await api.post<User>("/users", input);
  return response.data;
}

export async function updateStaff(
  userId: string,
  input: Partial<Pick<User, "name" | "email" | "role" | "isActive" | "isArchived">>
): Promise<User> {
  const response = await api.patch<User>(`/users/${userId}`, input);
  return response.data;
}

export async function getSalesReport(): Promise<SalesReport> {
  const response = await api.get<SalesReport>("/reports/sales");
  return response.data;
}
