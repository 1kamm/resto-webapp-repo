import type { OrderStatus, TableStatus } from "../types/domain";

const orderColors: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  IN_PROGRESS: "bg-blue-100 text-blue-800",
  READY: "bg-emerald-100 text-emerald-800",
  SERVED: "bg-violet-100 text-violet-800",
  PAID: "bg-slate-200 text-slate-700",
  CANCELLED: "bg-red-100 text-red-800"
};
const tableColors: Record<TableStatus, string> = {
  AVAILABLE: "bg-emerald-100 text-emerald-800",
  OCCUPIED: "bg-amber-100 text-amber-800",
  INACTIVE: "bg-slate-200 text-slate-700"
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${orderColors[status]}`}>{status.replace("_", " ")}</span>;
}
export function TableStatusBadge({ status }: { status: TableStatus }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${tableColors[status]}`}>{status}</span>;
}
