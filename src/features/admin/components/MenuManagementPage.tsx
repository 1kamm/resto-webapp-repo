import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { createMenuItem, getMenuItems, updateMenuItem } from "../../../shared/api/restaurantApi";
import { formatMenuCategory } from "../../../shared/utils/formatLabels";

const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

export function MenuManagementPage() {
  const queryClient = useQueryClient();
  const menuQuery = useQuery({ queryKey: ["menu-items"], queryFn: getMenuItems });
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", category: "", price: "" });
  const createMutation = useMutation({
    mutationFn: createMenuItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["menu-items"] });
      setName("");
      setCategory("");
      setPrice("");
      toast.success("Menu item added successfully.");
    },
    onError: () => toast.error("Failed to add menu item.")
  });
  const updateMutation = useMutation({
    mutationFn: ({ itemId, update }: {
      itemId: string;
      update: { name?: string; category?: string; price?: number; isAvailable?: boolean };
    }) => updateMenuItem(itemId, update),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["menu-items"] });
      setEditingItemId(null);
      toast.success("Menu item updated successfully.");
    },
    onError: () => toast.error("Failed to update menu item.")
  });
  const archiveMutation = useMutation({
    mutationFn: (itemId: string) => updateMenuItem(itemId, { isActive: false }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["menu-items"] }),
    onError: () => toast.error("Failed to archive menu item.")
  });

  function submitMenu(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createMutation.mutate({ name, category, price: Number(price), isAvailable: true });
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-blue-700">Admin</p>
        <h1 className="mt-1 text-2xl font-bold">Manage menu</h1>
        <p className="mt-2 text-sm text-slate-600">Unavailable items remain saved but cannot be ordered.</p>
      </header>
      {menuQuery.error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Failed to load menu items.</p>}
      <form onSubmit={submitMenu} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm font-medium">Menu name
          <input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Category
          <input required maxLength={60} value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="text-sm font-medium">Price (IDR)
          <input required type="number" min="0" step="100" value={price} onChange={(event) => setPrice(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3" />
        </label>
        <button disabled={createMutation.isPending} className="min-h-11 self-end rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          {createMutation.isPending ? "Saving..." : "Add menu item"}
        </button>
      </form>

      <section className="space-y-3">
        {menuQuery.isLoading ? <p className="text-sm text-slate-500">Loading menu...</p> : (menuQuery.data ?? []).map((item) => (
          <article key={item.itemId} className="rounded-xl border border-slate-200 bg-white p-4">
            {editingItemId === item.itemId ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-sm font-medium">Name
                  <input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3" />
                </label>
                <label className="text-sm font-medium">Category
                  <input value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3" />
                </label>
                <label className="text-sm font-medium">Price (IDR)
                  <input type="number" min="0" step="100" value={draft.price} onChange={(event) => setDraft((current) => ({ ...current, price: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3" />
                </label>
              </div>
            ) : (
              <div>
                <h2 className="font-semibold">{item.name}</h2>
                <p className="text-sm text-slate-500">{formatMenuCategory(item.category)} · {currency.format(item.price)}</p>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex min-h-10 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={item.isAvailable}
                  disabled={updateMutation.isPending}
                  onChange={(event) => updateMutation.mutate({
                    itemId: item.itemId,
                    update: { isAvailable: event.target.checked }
                  })}
                />
                Available
              </label>
              {editingItemId === item.itemId ? (
                <>
                  <button
                    type="button"
                    disabled={updateMutation.isPending || !draft.name.trim() || !draft.category.trim() ||
                      !Number.isFinite(Number(draft.price)) || Number(draft.price) < 0}
                    onClick={() => updateMutation.mutate({
                      itemId: item.itemId,
                      update: { name: draft.name.trim(), category: draft.category.trim(), price: Number(draft.price) }
                    })}
                    className="min-h-10 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Save
                  </button>
                  <button type="button" onClick={() => setEditingItemId(null)} className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium">Cancel</button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ name: item.name, category: formatMenuCategory(item.category), price: String(item.price) });
                    setEditingItemId(item.itemId);
                  }}
                  className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-50"
                >
                  Edit
                </button>
              )}
              <button
                type="button"
                disabled={archiveMutation.isPending}
                onClick={() => archiveMutation.mutate(item.itemId)}
                className="min-h-10 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Archive
              </button>
            </div>
          </article>
        ))}
        {!menuQuery.isLoading && !menuQuery.error && (menuQuery.data?.length ?? 0) === 0 && (
          <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">No active menu items.</p>
        )}
      </section>
    </div>
  );
}
