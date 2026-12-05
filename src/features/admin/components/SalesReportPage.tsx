import { useQuery } from "@tanstack/react-query";
import { getSalesReport } from "../../../shared/api/restaurantApi";
import type { PaymentMethod } from "../../../shared/types/domain";

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});
const methodLabels: Record<PaymentMethod, string> = {
  CASH: "Cash",
  QRIS: "QRIS",
  DEBIT: "Debit",
  CREDIT: "Credit"
};

export function SalesReportPage() {
  const reportQuery = useQuery({ queryKey: ["sales-report"], queryFn: getSalesReport });
  const report = reportQuery.data;
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Admin</p>
        <h1 className="mt-1 text-2xl font-bold">Sales report</h1>
        <p className="mt-2 text-sm text-slate-600">Summary of paid orders.</p>
      </header>
      {reportQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Failed to load sales report.</p>}
      {reportQuery.isLoading ? <p className="text-sm text-slate-500">Loading report...</p> : report && (
        <>
          <section className="grid gap-3 sm:grid-cols-2">
            <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Total sales</p><p className="mt-2 text-2xl font-bold">{currency.format(report.total)}</p></article>
            <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Paid transactions</p><p className="mt-2 text-2xl font-bold">{report.orderCount}</p></article>
          </section>
          <section className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold">Payment methods</h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {(Object.keys(methodLabels) as PaymentMethod[]).map((method) => (
                  <li key={method} className="flex justify-between py-3 text-sm"><span>{methodLabels[method]}</span><strong>{currency.format(report.paymentMethods[method] ?? 0)}</strong></li>
                ))}
              </ul>
            </article>
            <article className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold">Best-selling items</h2>
              {report.bestSelling.length === 0 ? <p className="mt-3 text-sm text-slate-500">No sales yet.</p> : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {report.bestSelling.slice(0, 5).map((item) => (
                    <li key={item.name} className="flex justify-between py-3 text-sm"><span>{item.name}</span><strong>{item.quantity} sold</strong></li>
                  ))}
                </ul>
              )}
            </article>
          </section>
        </>
      )}
    </div>
  );
}
