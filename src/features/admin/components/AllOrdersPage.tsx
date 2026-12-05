import { useQuery } from "@tanstack/react-query";
import { getOrders } from "../../../shared/api/restaurantApi";
import { CancelOrderAction } from "../../../shared/components/CancelOrderAction";
import { OrderStatusBadge } from "../../../shared/components/StatusBadge";
import { formatTableName } from "../../../shared/utils/formatLabels";

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

export function AllOrdersPage() {
  const ordersQuery = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Admin</p>
        <h1 className="mt-1 text-2xl font-bold">All orders</h1>
      </header>
      {ordersQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Failed to load orders.</p>}
      {ordersQuery.isLoading ? <p className="text-sm text-slate-500">Loading orders...</p> : (ordersQuery.data ?? []).length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">No transactions yet.</p>
      ) : (
        <div className="space-y-3">
          {(ordersQuery.data ?? []).map((order) => (
            <article key={order.orderId} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{formatTableName(order.customerName)}</h2>
                  <p className="text-sm text-slate-500">{order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}</p>
                </div>
                <div className="flex items-center gap-3">
                  <strong>{currency.format(order.totalAmount)}</strong>
                  <OrderStatusBadge status={order.status} />
                </div>
              </div>
              {order.cancellationReason && <p className="mt-2 text-sm text-slate-600">Cancellation reason: {order.cancellationReason}</p>}
              <CancelOrderAction orderId={order.orderId} status={order.status} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
