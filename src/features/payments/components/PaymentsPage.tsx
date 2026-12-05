import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { getOrders, payOrder } from "../../../shared/api/restaurantApi";
import { OrderStatusBadge } from "../../../shared/components/StatusBadge";
import { formatTableName } from "../../../shared/utils/formatLabels";
import type { PaymentMethod, PaymentReceipt } from "../../../shared/types/domain";

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});
const paymentMethods: Array<{ value: PaymentMethod; label: string }> = [
  { value: "CASH", label: "Cash" },
  { value: "QRIS", label: "QRIS" },
  { value: "DEBIT", label: "Debit" },
  { value: "CREDIT", label: "Credit" }
];

export function PaymentsPage() {
  const queryClient = useQueryClient();
  const [methods, setMethods] = useState<Record<string, PaymentMethod>>({});
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const ordersQuery = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const paymentMutation = useMutation({
    mutationFn: ({ orderId, method }: { orderId: string; method: PaymentMethod }) => payOrder(orderId, method),
    onSuccess: async (result) => {
      setReceipt(result.receipt);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["tables"] })
      ]);
      toast.success("Payment recorded successfully. The invoice is ready to print.");
    },
    onError: () => toast.error("Failed to process payment.")
  });
  const servedOrders = (ordersQuery.data ?? []).filter((order) => order.status === "SERVED");
  const issuedAt = receipt
    ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" })
      .format(new Date(receipt.issuedAt))
    : "";
  const receiptNumber = receipt
    ? `INV-${receipt.receiptId.padStart(6, "0")}`
    : "";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Cashier operations</p>
        <h1 className="mt-1 text-2xl font-bold">Payments</h1>
        <p className="mt-2 text-sm text-slate-600">Only served orders are available for payment.</p>
      </header>
      {receipt && (
        <section className="print-area rounded-xl border border-slate-200 bg-white p-6" aria-labelledby="receipt-title">
          <div className="no-print mb-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-11 rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700"
            >
              Print invoice
            </button>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="min-h-11 rounded-lg border border-slate-300 px-4 font-semibold hover:bg-slate-50"
            >
              Close
            </button>
          </div>
          <div className="border-b border-dashed border-slate-300 pb-4 text-center">
            <p className="font-bold">Restaurant Staff</p>
            <h2 id="receipt-title" className="mt-2 text-lg font-bold">Invoice / Payment Receipt</h2>
            <p className="mt-1 text-sm">No. {receiptNumber}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 py-4 text-sm">
            <dt className="text-slate-500">Date</dt><dd className="text-right">{issuedAt}</dd>
            <dt className="text-slate-500">Table</dt><dd className="text-right">{formatTableName(receipt.order.customerName)}</dd>
            <dt className="text-slate-500">Cashier</dt><dd className="text-right">{receipt.cashierName}</dd>
            <dt className="text-slate-500">Payment method</dt>
            <dd className="text-right">{paymentMethods.find((method) => method.value === receipt.paymentMethod)?.label ?? receipt.paymentMethod}</dd>
          </dl>
          <div className="space-y-3 border-y border-dashed border-slate-300 py-4 text-sm">
            {receipt.order.items.map((item) => (
              <div key={item.itemId} className="flex justify-between gap-4">
                <div>
                  <p>{item.name}</p>
                  <p className="text-slate-500">{item.quantity} × {currency.format(item.unitPrice)}</p>
                </div>
                <p className="font-medium">{currency.format(item.quantity * item.unitPrice)}</p>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-4 text-lg font-bold">
            <p>Total</p>
            <p>{currency.format(receipt.order.totalAmount)}</p>
          </div>
          <p className="mt-5 text-center text-xs text-slate-500">Thank you for your visit.</p>
        </section>
      )}
      {ordersQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Failed to load payment data. Try reloading the page.</p>}
      {ordersQuery.isLoading ? <p className="text-sm text-slate-500">Loading payments...</p> : servedOrders.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">There are no orders ready for payment.</section>
      ) : (
        <div className="space-y-4">
          {servedOrders.map((order) => (
            <article key={order.orderId} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{formatTableName(order.customerName)}</h2>
                  <p className="mt-1 text-sm text-slate-500">{order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}</p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
                <div>
                  <p className="text-sm text-slate-500">Amount due</p>
                  <p className="text-xl font-bold">{currency.format(order.totalAmount)}</p>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="text-sm font-medium">
                    Payment method
                    <select
                      value={methods[order.orderId] ?? "CASH"}
                      onChange={(event) => {
                        const selected = paymentMethods.find((method) => method.value === event.target.value);
                        if (selected) {
                          setMethods((current) => ({ ...current, [order.orderId]: selected.value }));
                        }
                      }}
                      className="mt-1 block h-11 rounded-lg border border-slate-300 bg-white px-3"
                    >
                      {paymentMethods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}
                    </select>
                  </label>
                  <button
                    type="button"
                    disabled={paymentMutation.isPending}
                    onClick={() => paymentMutation.mutate({
                      orderId: order.orderId,
                      method: methods[order.orderId] ?? "CASH"
                    })}
                    className="min-h-11 rounded-lg bg-emerald-600 px-4 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {paymentMutation.isPending ? "Processing..." : "Record payment"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
