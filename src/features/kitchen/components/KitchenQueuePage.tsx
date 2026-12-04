import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getOrders, updateOrderStatus } from "../../../shared/api/restaurantApi";
import { OrderStatusBadge } from "../../../shared/components/StatusBadge";
import type { OrderStatus } from "../../../shared/types/domain";

export function KitchenQueuePage() {
  const queryClient = useQueryClient();
  const ordersQuery = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      updateOrderStatus(orderId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
    onError: () => toast.error("Status pesanan gagal diperbarui.")
  });
  const activeOrders = (ordersQuery.data ?? []).filter((order) =>
    order.status === "PENDING" || order.status === "IN_PROGRESS"
  );

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Operasional dapur</p>
        <h1 className="mt-1 text-2xl font-bold">Antrean pesanan</h1>
        <p className="mt-2 text-sm text-slate-600">Perbarui status agar waiter dan kasir mengetahui progres pesanan.</p>
      </header>
      {ordersQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Antrean gagal dimuat. Coba muat ulang halaman.</p>}
      {ordersQuery.isLoading ? <p className="text-sm text-slate-500">Memuat antrean...</p> : activeOrders.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Belum ada pesanan baru untuk disiapkan.</section>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {activeOrders.map((order) => (
            <article key={order.orderId} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{order.customerName}</h2>
                  <p className="text-sm text-slate-500">#{order.orderId} · {new Date(order.orderDate).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>
              <ul className="my-4 space-y-2 border-y border-slate-100 py-4">
                {order.items.map((item) => (
                  <li key={item.itemId} className="flex justify-between gap-3">
                    <span>{item.name}</span><strong>× {item.quantity}</strong>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate({
                  orderId: order.orderId,
                  status: order.status === "PENDING" ? "IN_PROGRESS" : "READY"
                })}
                className="min-h-11 w-full rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {statusMutation.isPending ? "Memperbarui..." : order.status === "PENDING" ? "Mulai disiapkan" : "Tandai siap"}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
