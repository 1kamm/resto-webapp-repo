import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChefHat, CreditCard, ShoppingBag, Table2, Users, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../auth/store/authStore";
import { getMenuItems, getOrders, getStaff, getTables, getSalesReport } from "../../../shared/api/restaurantApi";
import type { UserRole } from "../../../shared/types/domain";
import { isActiveOrder } from "../../../shared/utils/orderStatus";

const roleCopy: Record<UserRole, { title: string; description: string }> = {
  ADMIN: { title: "Restaurant overview", description: "Manage menus, tables and staff, and monitor restaurant transactions." },
  WAITER: { title: "Tables and orders", description: "Take customer orders and track dishes that are ready to serve." },
  CHEF: { title: "Kitchen operations", description: "View the latest queue and update order preparation progress." },
  CASHIER: { title: "Cashier operations", description: "Process served orders and track payments." }
};

const actions: Record<UserRole, Array<{ label: string; description: string; to: string; icon: typeof ShoppingBag }>> = {
  ADMIN: [
    { label: "Manage menu", description: "Add menu items or update availability.", to: "/admin/menu", icon: UtensilsCrossed },
    { label: "Staff accounts", description: "Create and manage staff accounts.", to: "/admin/users", icon: Users },
    { label: "Restaurant tables", description: "Manage table capacity and status.", to: "/admin/tables", icon: Table2 },
    { label: "Sales report", description: "View transactions and best-selling items.", to: "/admin/reports", icon: CreditCard }
  ],
  WAITER: [
    { label: "Create an order", description: "Select a table and record a customer order.", to: "/orders/new", icon: ShoppingBag },
    { label: "Table list", description: "Check which tables are available.", to: "/tables", icon: Table2 },
    { label: "Active orders", description: "Track orders and mark them as served.", to: "/orders", icon: UtensilsCrossed }
  ],
  CHEF: [
    { label: "Kitchen queue", description: "Start preparing orders and mark them as ready.", to: "/kitchen", icon: ChefHat },
    { label: "Menu availability", description: "View menu items currently available.", to: "/menu", icon: UtensilsCrossed }
  ],
  CASHIER: [
    { label: "Payments", description: "Process orders that have been served.", to: "/payments", icon: CreditCard },
    { label: "Menu catalog", description: "View the restaurant menu.", to: "/menu", icon: UtensilsCrossed }
  ]
};

export function RoleDashboard() {
  const user = useAuthStore((state) => state.user);
  const role = user?.role ?? "WAITER";
  const isAdmin = role === "ADMIN";
  const hasTables = isAdmin || role === "WAITER";
  const ordersQuery = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const tablesQuery = useQuery({ queryKey: ["tables"], queryFn: getTables, enabled: hasTables });
  const menuQuery = useQuery({ queryKey: ["menu-items"], queryFn: getMenuItems, enabled: isAdmin });
  const staffQuery = useQuery({ queryKey: ["staff"], queryFn: () => getStaff(), enabled: isAdmin });
  const salesQuery = useQuery({ queryKey: ["sales-report"], queryFn: getSalesReport, enabled: isAdmin });

  const activeOrders = ordersQuery.data?.filter((order) => isActiveOrder(order.status)) ?? [];
  const orderCount = activeOrders.length;
  const availableTables = tablesQuery.data?.filter((table) => table.status === "AVAILABLE").length ?? 0;
  const activeMenuItems = menuQuery.data?.filter((item) => item.isAvailable).length ?? 0;
  const metrics = isAdmin
    ? [
        { label: "Active orders", value: orderCount, to: "/admin/orders" },
        { label: "Available tables", value: availableTables, to: "/admin/tables" },
        { label: "Available menu items", value: activeMenuItems, to: "/admin/menu" },
        { label: "Staff accounts", value: staffQuery.data?.length ?? 0, to: "/admin/users" },
        { label: "Paid transactions", value: salesQuery.data?.orderCount ?? 0, to: "/admin/reports" }
      ]
    : role === "WAITER"
      ? [
          { label: "Available tables", value: availableTables, to: "/tables" },
          { label: "My orders", value: orderCount, to: "/orders" },
          { label: "Ready to serve", value: activeOrders.filter((order) => order.status === "READY").length, to: "/orders" }
        ]
      : role === "CHEF"
        ? [
            { label: "Waiting to be prepared", value: ordersQuery.data?.filter((order) => order.status === "PENDING").length ?? 0, to: "/kitchen" },
            { label: "In preparation", value: ordersQuery.data?.filter((order) => order.status === "IN_PROGRESS").length ?? 0, to: "/kitchen" }
          ]
        : [
            { label: "Awaiting payment", value: orderCount, to: "/payments" }
          ];
  const hasError = ordersQuery.error || tablesQuery.error || menuQuery.error || staffQuery.error || salesQuery.error;

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-medium text-blue-700">{role}</p>
        <h1 className="mt-1 text-2xl font-bold">{roleCopy[role].title}, {user?.name}</h1>
        <p className="mt-2 text-sm text-slate-600">{roleCopy[role].description}</p>
      </header>
      {hasError && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Some dashboard data could not be loaded. Open the relevant page to try again.</p>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label="Summary">
        {metrics.map((metric) => (
          <Link key={metric.label} to={metric.to} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300">
            <p className="text-sm text-slate-500">{metric.label}</p>
            <p className="mt-2 text-2xl font-bold">{metric.value}</p>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Quick actions</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {actions[role].map(({ label, description, to, icon: Icon }) => (
            <Link key={label} to={to} className="group rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 hover:shadow-sm">
              <div className="flex items-center justify-between">
                <Icon className="text-blue-700" size={21} aria-hidden="true" />
                <ArrowRight className="text-slate-400 transition-transform group-hover:translate-x-1" size={18} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-semibold">{label}</h3>
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
