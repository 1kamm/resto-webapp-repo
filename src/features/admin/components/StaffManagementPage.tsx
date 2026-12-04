import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useAuthStore } from "../../auth/store/authStore";
import { createStaff, getStaff, updateStaff } from "../../../shared/api/restaurantApi";
import type { UserRole } from "../../../shared/types/domain";

const roleLabels: Record<UserRole, string> = {
  ADMIN: "Admin",
  WAITER: "Waiter",
  CHEF: "Chef",
  CASHIER: "Kasir"
};
const roles: UserRole[] = ["WAITER", "CHEF", "CASHIER", "ADMIN"];

export function StaffManagementPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const usersQuery = useQuery({ queryKey: ["staff"], queryFn: getStaff });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("WAITER");
  const createMutation = useMutation({
    mutationFn: createStaff,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["staff"] });
      setName("");
      setEmail("");
      setPassword("");
      setRole("WAITER");
      toast.success("Akun staf berhasil dibuat.");
    },
    onError: () => toast.error("Akun gagal dibuat. Pastikan email belum dipakai.")
  });
  const updateMutation = useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      updateStaff(userId, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["staff"] }),
    onError: () => toast.error("Status akun gagal diperbarui.")
  });

  function submitStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createMutation.mutate({ name, email, password, role });
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Admin</p>
        <h1 className="mt-1 text-2xl font-bold">Akun staf lokal</h1>
        <p className="mt-2 text-sm text-slate-600">Akun email/password dikelola aplikasi dan disimpan sebagai hash di database.</p>
      </header>
      {usersQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Akun staf gagal dimuat.</p>}
      <form onSubmit={submitStaff} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <label className="text-sm font-medium">Nama
          <input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Email
          <input required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Password awal
          <input required type="password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Role
          <select value={role} onChange={(event) => setRole(event.target.value as UserRole)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
            {roles.map((item) => <option key={item} value={item}>{roleLabels[item]}</option>)}
          </select>
        </label>
        <button disabled={createMutation.isPending} className="min-h-11 rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:col-span-2 sm:justify-self-end">
          {createMutation.isPending ? "Membuat akun..." : "Buat akun staf"}
        </button>
      </form>

      <section className="space-y-3">
        {usersQuery.isLoading ? <p className="text-sm text-slate-500">Memuat akun...</p> : (usersQuery.data ?? []).map((staff) => (
          <article key={staff.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div>
              <h2 className="font-semibold">{staff.name}</h2>
              <p className="text-sm text-slate-500">{staff.email} · {roleLabels[staff.role]}</p>
            </div>
            <button
              type="button"
              disabled={staff.userId === currentUser?.userId || updateMutation.isPending}
              onClick={() => updateMutation.mutate({ userId: staff.userId, isActive: !staff.isActive })}
              className={`min-h-10 rounded-lg border px-3 text-sm font-medium disabled:opacity-50 ${staff.isActive ? "border-slate-300 hover:bg-slate-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"}`}
            >
              {staff.isActive ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </article>
        ))}
      </section>
    </div>
  );
}
