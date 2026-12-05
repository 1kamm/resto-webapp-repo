import { useQuery } from "@tanstack/react-query";
import { getTables } from "../../../shared/api/restaurantApi";
import { TableStatusBadge } from "../../../shared/components/StatusBadge";

export function TablesPage() {
  const tablesQuery = useQuery({ queryKey: ["tables"], queryFn: getTables });
  const tables = tablesQuery.data ?? [];
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Waiter operations</p>
        <h1 className="mt-1 text-2xl font-bold">Table availability</h1>
        <p className="mt-2 text-sm text-slate-600">Choose an available table when creating an order.</p>
      </header>
      {tablesQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Failed to load tables.</p>}
      {tablesQuery.isLoading ? <p className="text-sm text-slate-500">Loading tables...</p> : tables.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">No tables found.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tables.map((table) => (
            <article key={table.tableId} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Table {table.number}</h2>
                <TableStatusBadge status={table.status} />
              </div>
              <p className="mt-2 text-sm text-slate-500">{table.capacity} seats</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
