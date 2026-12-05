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
  isArchived: boolean;
}

export interface MenuItem {
  itemId: string;
  name: string;
  category: string;
  price: number;
  isAvailable: boolean;
  isActive: boolean;
}

export interface RestaurantTable {
  tableId: string;
  number: number;
  capacity: number;
  status: TableStatus;
}

export interface OrderItem {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface RestaurantOrder {
  orderId: string;
  tableId: string;
  waiterId: string;
  customerName: string;
  orderDate: string;
  status: OrderStatus;
  totalAmount: number;
  cancellationReason?: string;
  items: OrderItem[];
  paymentMethod?: PaymentMethod;
}

export interface PaymentReceipt {
  receiptId: string;
  paymentId: string;
  issuedAt: string;
  paymentMethod: PaymentMethod;
  cashierName: string;
  order: RestaurantOrder;
}

export interface PaymentResult {
  order: RestaurantOrder;
  receipt: PaymentReceipt;
}

export interface SalesReport {
  total: number;
  orderCount: number;
  paymentMethods: Record<PaymentMethod, number>;
  bestSelling: Array<{ name: string; quantity: number }>;
}
