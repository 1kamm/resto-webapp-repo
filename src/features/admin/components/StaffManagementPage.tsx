import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { useAuthStore } from "../../auth/store/authStore";
import { createStaff, getStaff, updateStaff } from "../../../shared/api/restaurantApi";
import { getRequestErrorMessage } from "../../../shared/utils/requestError";
import type { UserRole } from "../../../shared/types/domain";

const roleLabels: Record<UserRole, string> = {
  ADMIN: "Administrator",
  WAITER: "Waiter",
  CHEF: "Chef",
  CASHIER: "Cashier"
};
const roles: UserRole[] = ["WAITER", "CHEF", "CASHIER", "ADMIN"];

export function StaffManagementPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const usersQuery = useQuery({ queryKey: ["staff", "including-archived"], queryFn: () => getStaff(true) });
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
      toast.success("Staff account created successfully.");
    },
    onError: () => toast.error("Failed to create account. Make sure the email is not already in use.")
  });
  const updateMutation = useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      updateStaff(userId, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["staff"] }),
    onError: () => toast.error("Failed to update account status.")
  });
  const archiveMutation = useMutation({
    mutationFn: ({ userId, isArchived }: { userId: string; isArchived: boolean }) =>
      updateStaff(userId, { isArchived }),
    onSuccess: async (_staff, { isArchived }) => {
      await queryClient.invalidateQueries({ queryKey: ["staff"] });
      toast.success(isArchived ? "Staff account archived." : "Staff account restored.");
    },
    onError: (error: unknown) => toast.error(getRequestErrorMessage(error))
  });
  const staff = usersQuery.data ?? [];
  const activeStaff = staff.filter((item) => !item.isArchived);
  const archivedStaff = staff.filter((item) => item.isArchived);

  function submitStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createMutation.mutate({ name, email, password, role });
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Admin</p>
        <h1 className="mt-1 text-2xl font-bold">Staff accounts</h1>
        <p className="mt-2 text-sm text-slate-600">Email and password accounts are managed by the application; passwords are stored as hashes in the database.</p>
      </header>
      {usersQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Failed to load staff accounts.</p>}
      <form onSubmit={submitStaff} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <label className="text-sm font-medium">Name
          <input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Email
          <input required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Temporary password
          <input required type="password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Role
          <select value={role} onChange={(event) => setRole(event.target.value as UserRole)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3">
            {roles.map((item) => <option key={item} value={item}>{roleLabels[item]}</option>)}
          </select>
        </label>
        <button disabled={createMutation.isPending} className="min-h-11 rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700 disabled:opacity-50 sm:col-span-2 sm:justify-self-end">
          {createMutation.isPending ? "Creating account..." : "Create staff account"}
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Staff accounts</h2>
        {usersQuery.isLoading ? <p className="text-sm text-slate-500">Loading accounts...</p> : activeStaff.map((staffMember) => (
          <article key={staffMember.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
            <div>
              <h3 className="font-semibold">{staffMember.name}</h3>
              <p className="text-sm text-slate-500">{staffMember.email} · {roleLabels[staffMember.role]}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={staffMember.userId === currentUser?.userId || updateMutation.isPending}
                onClick={() => updateMutation.mutate({ userId: staffMember.userId, isActive: !staffMember.isActive })}
                className={`min-h-10 rounded-lg border px-3 text-sm font-medium disabled:opacity-50 ${staffMember.isActive ? "border-slate-300 hover:bg-slate-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"}`}
              >
                {staffMember.isActive ? "Deactivate" : "Activate"}
              </button>
              <button
                type="button"
                disabled={staffMember.userId === currentUser?.userId || archiveMutation.isPending}
                onClick={() => {
                  if (window.confirm(`Archive ${staffMember.name}? They will no longer be able to sign in. Existing order and payment history will be kept.`)) {
                    archiveMutation.mutate({ userId: staffMember.userId, isArchived: true });
                  }
                }}
                className="min-h-10 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Archive account
              </button>
            </div>
          </article>
        ))}
      </section>
      {archivedStaff.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Archived staff accounts</h2>
          {archivedStaff.map((staffMember) => (
            <article key={staffMember.userId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <h3 className="font-semibold">{staffMember.name}</h3>
                <p className="text-sm text-slate-500">{staffMember.email} · {roleLabels[staffMember.role]} · Archived</p>
              </div>
              <button
                type="button"
                disabled={archiveMutation.isPending}
                onClick={() => archiveMutation.mutate({ userId: staffMember.userId, isArchived: false })}
                className="min-h-10 rounded-lg border border-emerald-200 px-3 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
              >
                Restore account
              </button>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
