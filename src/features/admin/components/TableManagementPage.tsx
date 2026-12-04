import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { createTable, getTables, updateTable } from "../../../shared/api/restaurantApi";
import { TableStatusBadge } from "../../../shared/components/StatusBadge";

export function TableManagementPage() {
  const queryClient = useQueryClient();
  const tablesQuery = useQuery({ queryKey: ["tables"], queryFn: getTables });
  const [number, setNumber] = useState("");
  const [capacity, setCapacity] = useState("");
  const createMutation = useMutation({
    mutationFn: createTable,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tables"] });
      setNumber("");
      setCapacity("");
      toast.success("Meja berhasil ditambahkan.");
    },
    onError: () => toast.error("Meja gagal ditambahkan. Nomor meja mungkin sudah digunakan.")
  });
  const statusMutation = useMutation({
    mutationFn: ({ tableId, status }: { tableId: string; status: "AVAILABLE" | "INACTIVE" }) =>
      updateTable(tableId, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tables"] }),
    onError: () => toast.error("Status meja gagal diperbarui.")
  });

  function submitTable(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createMutation.mutate({ number: Number(number), capacity: Number(capacity) });
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Admin</p>
        <h1 className="mt-1 text-2xl font-bold">Pengaturan meja</h1>
      </header>
      {tablesQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Data meja gagal dimuat.</p>}
      <form onSubmit={submitTable} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
        <label className="text-sm font-medium">Nomor meja
          <input required type="number" min="1" step="1" value={number} onChange={(event) => setNumber(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Kapasitas kursi
          <input required type="number" min="1" step="1" value={capacity} onChange={(event) => setCapacity(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <button disabled={createMutation.isPending} className="min-h-11 self-end rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          Tambah meja
        </button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(tablesQuery.data ?? []).map((table) => (
          <article key={table.tableId} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-lg font-bold">Meja {table.number}</h2><p className="text-sm text-slate-500">{table.capacity} kursi</p></div>
              <TableStatusBadge status={table.status} />
            </div>
            <button
              type="button"
              disabled={statusMutation.isPending || table.status === "OCCUPIED"}
              onClick={() => statusMutation.mutate({
                tableId: table.tableId,
                status: table.status === "INACTIVE" ? "AVAILABLE" : "INACTIVE"
              })}
              className="mt-4 min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
            >
              {table.status === "INACTIVE" ? "Aktifkan meja" : table.status === "OCCUPIED" ? "Sedang digunakan" : "Nonaktifkan"}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
