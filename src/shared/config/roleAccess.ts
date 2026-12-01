import { LayoutDashboard, Table2, ShoppingBag, ChefHat, CreditCard, UtensilsCrossed, Users, BarChart3, ClipboardList } from "lucide-react";
import { UserRole, type UserRole as UserRoleType } from "../types/role";

export interface AccessRoute {
  path: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: UserRoleType[];
}

export const navigation: AccessRoute[] = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: [UserRole.ADMIN, UserRole.WAITER, UserRole.CHEF, UserRole.CASHIER] },
  { path: "/tables", label: "Tables", icon: Table2, roles: [UserRole.WAITER] },
  { path: "/orders", label: "Orders", icon: ShoppingBag, roles: [UserRole.WAITER] },
  { path: "/kitchen", label: "Kitchen", icon: ChefHat, roles: [UserRole.CHEF, UserRole.ADMIN] },
  { path: "/payments", label: "Payments", icon: CreditCard, roles: [UserRole.CASHIER, UserRole.ADMIN] },
  { path: "/menu", label: "Menu", icon: UtensilsCrossed, roles: [UserRole.ADMIN, UserRole.WAITER, UserRole.CHEF, UserRole.CASHIER] },
  { path: "/admin/orders", label: "All Orders", icon: ClipboardList, roles: [UserRole.ADMIN] },
  { path: "/admin/menu", label: "Manage Menu", icon: UtensilsCrossed, roles: [UserRole.ADMIN] },
  { path: "/admin/tables", label: "Manage Tables", icon: Table2, roles: [UserRole.ADMIN] },
  { path: "/admin/users", label: "Staff", icon: Users, roles: [UserRole.ADMIN] },
  { path: "/admin/reports", label: "Reports", icon: BarChart3, roles: [UserRole.ADMIN] }
];

export const routeRoles: Record<string, UserRoleType[]> = {
  "/dashboard": [UserRole.ADMIN, UserRole.WAITER, UserRole.CHEF, UserRole.CASHIER],
  "/tables": [UserRole.WAITER],
  "/orders": [UserRole.WAITER],
  "/orders/new": [UserRole.WAITER],
  "/kitchen": [UserRole.CHEF, UserRole.ADMIN],
  "/payments": [UserRole.CASHIER, UserRole.ADMIN],
  "/menu": [UserRole.ADMIN, UserRole.WAITER, UserRole.CHEF, UserRole.CASHIER],
  "/admin/orders": [UserRole.ADMIN],
  "/admin/menu": [UserRole.ADMIN],
  "/admin/tables": [UserRole.ADMIN],
  "/admin/users": [UserRole.ADMIN],
  "/admin/reports": [UserRole.ADMIN]
};
