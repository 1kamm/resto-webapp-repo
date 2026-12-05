import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getMenuItems, setMenuAvailability } from "../../../shared/api/restaurantApi";
import { useAuthStore } from "../../auth/store/authStore";
import { formatMenuCategory } from "../../../shared/utils/formatLabels";

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

export function MenuCatalogPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.user?.role);
  const menuQuery = useQuery({ queryKey: ["menu-items"], queryFn: getMenuItems });
  const availabilityMutation = useMutation({
    mutationFn: ({ itemId, isAvailable }: { itemId: string; isAvailable: boolean }) =>
      setMenuAvailability(itemId, isAvailable),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["menu-items"] }),
    onError: () => toast.error("Failed to update menu availability.")
  });
  const canUpdateAvailability = role === "ADMIN" || role === "CHEF";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Restaurant menu</p>
        <h1 className="mt-1 text-2xl font-bold">Menu catalog</h1>
      </header>
      {menuQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-slate-700">Failed to load menu.</p>}
      {menuQuery.isLoading ? <p className="text-sm text-slate-500">Loading menu...</p> : (menuQuery.data ?? []).length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">No active menu items.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {(menuQuery.data ?? []).map((item) => (
            <article key={item.itemId} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div><h2 className="font-semibold">{item.name}</h2><p className="mt-1 text-sm text-slate-500">{formatMenuCategory(item.category)}</p></div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.isAvailable ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
                  {item.isAvailable ? "Available" : "Sold out"}
                </span>
              </div>
              <p className="mt-4 text-lg font-bold">{currency.format(item.price)}</p>
              {canUpdateAvailability && (
                <button
                  type="button"
                  disabled={availabilityMutation.isPending}
                  onClick={() => availabilityMutation.mutate({ itemId: item.itemId, isAvailable: !item.isAvailable })}
                  className="mt-3 min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  {item.isAvailable ? "Mark as sold out" : "Mark as available"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
