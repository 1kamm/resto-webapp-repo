import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useAuthStore } from "../../auth/store/authStore";
import { createOrder, getMenuItems, getOrders, getTables, updateOrderStatus } from "../../../shared/api/restaurantApi";
import { OrderStatusBadge } from "../../../shared/components/StatusBadge";
import type { OrderStatus } from "../../../shared/types/domain";

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

export function WaiterOrdersPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const [tableId, setTableId] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const tablesQuery = useQuery({ queryKey: ["tables"], queryFn: getTables });
  const menuQuery = useQuery({ queryKey: ["menu-items"], queryFn: getMenuItems });
  const ordersQuery = useQuery({ queryKey: ["orders"], queryFn: getOrders });

  const createMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["tables"] })
      ]);
      setQuantities({});
      setTableId("");
      toast.success("Pesanan berhasil dikirim ke dapur.");
    },
    onError: () => toast.error("Pesanan gagal dibuat. Periksa meja dan menu yang dipilih.")
  });
  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      updateOrderStatus(orderId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
    onError: () => toast.error("Status pesanan gagal diperbarui.")
  });

  const availableTables = tablesQuery.data?.filter((table) => table.status === "AVAILABLE") ?? [];
  const menuItems = menuQuery.data?.filter((item) => item.isAvailable) ?? [];
  const orderItems = Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([itemId, quantity]) => ({ itemId, quantity }));
  const total = menuItems.reduce((sum, item) =>
    sum + item.price * (quantities[item.itemId] ?? 0), 0
  );
  const loading = tablesQuery.isLoading || menuQuery.isLoading || ordersQuery.isLoading;
  const error = tablesQuery.error || menuQuery.error || ordersQuery.error;

  function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !tableId || !orderItems.length) {
      toast.error("Pilih meja dan minimal satu menu.");
      return;
    }
    createMutation.mutate({ tableId, items: orderItems });
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Operasional waiter</p>
        <h1 className="mt-1 text-2xl font-bold">Pesanan meja</h1>
        <p className="mt-2 text-sm text-slate-600">Catat pesanan pelanggan dine-in dan kirim ke antrean dapur.</p>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Data gagal dimuat. Coba muat ulang halaman.</p>}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Buat pesanan</h2>
        {availableTables.length === 0 && !tablesQuery.isLoading ? (
          <p className="mt-3 text-sm text-slate-600">Tidak ada meja tersedia saat ini.</p>
        ) : (
          <form className="mt-4 space-y-4" onSubmit={(event) => void submitOrder(event)}>
            <label className="block text-sm font-medium">
              Meja
              <select
                required
                value={tableId}
                onChange={(event) => setTableId(event.target.value)}
                className="mt-1 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 sm:max-w-xs"
              >
                <option value="">Pilih meja tersedia</option>
                {availableTables.map((table) => (
                  <option key={table.tableId} value={table.tableId}>
                    Meja {table.number} · {table.capacity} kursi
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-3 md:grid-cols-2">
              {menuItems.map((item) => (
                <div key={item.itemId} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-slate-500">{item.category} · {currency.format(item.price)}</p>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <span className="sr-only">Jumlah {item.name}</span>
                    <input
                      aria-label={`Jumlah ${item.name}`}
                      type="number"
                      min="0"
                      max="99"
                      value={quantities[item.itemId] ?? 0}
                      onChange={(event) => setQuantities((current) => ({
                        ...current,
                        [item.itemId]: Math.max(0, Math.min(99, Number(event.target.value)))
                      }))}
                      className="h-10 w-20 rounded-lg border border-slate-300 px-2"
                    />
                  </label>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="font-semibold">Total: {currency.format(total)}</p>
              <button
                type="submit"
                disabled={createMutation.isPending || loading || total <= 0}
                className="min-h-11 rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createMutation.isPending ? "Mengirim..." : "Kirim ke dapur"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Pesanan berjalan</h2>
        {ordersQuery.isLoading ? <p className="mt-3 text-sm text-slate-500">Memuat pesanan...</p> : (
          <div className="mt-4 space-y-3">
            {(ordersQuery.data ?? []).filter((order) =>
              order.waiterId === user?.userId && order.status !== "PAID" && order.status !== "CANCELLED"
            ).map((order) => (
              <article key={order.orderId} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{order.customerName}</h3>
                    <p className="text-sm text-slate-500">{order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <OrderStatusBadge status={order.status} />
                    {order.status === "READY" && (
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ orderId: order.orderId, status: "SERVED" })}
                        className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50"
                      >
                        Tandai disajikan
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-sm font-medium">{currency.format(order.totalAmount)}</p>
              </article>
            ))}
            {!(ordersQuery.data ?? []).some((order) =>
              order.waiterId === user?.userId && order.status !== "PAID" && order.status !== "CANCELLED"
            ) && (
              <p className="text-sm text-slate-500">Belum ada pesanan berjalan.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
