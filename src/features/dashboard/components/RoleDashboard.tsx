import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChefHat, CreditCard, ShoppingBag, Table2, Users, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../auth/store/authStore";
import { getMenuItems, getOrders, getStaff, getTables, getSalesReport } from "../../../shared/api/restaurantApi";
import type { UserRole } from "../../../shared/types/domain";

const roleCopy: Record<UserRole, { title: string; description: string }> = {
  ADMIN: { title: "Ringkasan restoran", description: "Kelola menu, meja, staf, dan pantau transaksi restoran." },
  WAITER: { title: "Meja dan pesanan", description: "Catat pesanan pelanggan dan pantau hidangan yang siap disajikan." },
  CHEF: { title: "Operasional dapur", description: "Lihat antrean terbaru dan perbarui progres persiapan pesanan." },
  CASHIER: { title: "Operasional kasir", description: "Proses pesanan yang telah disajikan dan pantau pembayaran." }
};

const actions: Record<UserRole, Array<{ label: string; description: string; to: string; icon: typeof ShoppingBag }>> = {
  ADMIN: [
    { label: "Kelola menu", description: "Tambah menu atau ubah ketersediaan.", to: "/admin/menu", icon: UtensilsCrossed },
    { label: "Akun staf", description: "Buat dan atur akun lokal staf.", to: "/admin/users", icon: Users },
    { label: "Meja restoran", description: "Atur kapasitas dan status meja.", to: "/admin/tables", icon: Table2 },
    { label: "Laporan penjualan", description: "Lihat transaksi dan menu terlaris.", to: "/admin/reports", icon: CreditCard }
  ],
  WAITER: [
    { label: "Buat pesanan", description: "Pilih meja dan catat pesanan pelanggan.", to: "/orders/new", icon: ShoppingBag },
    { label: "Daftar meja", description: "Cek meja yang tersedia.", to: "/tables", icon: Table2 },
    { label: "Pesanan berjalan", description: "Pantau pesanan dan tandai saat disajikan.", to: "/orders", icon: UtensilsCrossed }
  ],
  CHEF: [
    { label: "Antrean dapur", description: "Mulai menyiapkan dan tandai pesanan siap.", to: "/kitchen", icon: ChefHat },
    { label: "Ketersediaan menu", description: "Lihat menu yang sedang dijual.", to: "/menu", icon: UtensilsCrossed }
  ],
  CASHIER: [
    { label: "Pembayaran", description: "Proses pesanan yang sudah disajikan.", to: "/payments", icon: CreditCard },
    { label: "Daftar menu", description: "Lihat menu restoran.", to: "/menu", icon: UtensilsCrossed }
  ]
};

export function RoleDashboard() {
  const user = useAuthStore((state) => state.user);
  const role = user?.role ?? "WAITER";
  const isAdmin = role === "ADMIN";
  const hasTables = isAdmin || role === "WAITER";
  const ordersQuery = useQuery({ queryKey: ["orders"], queryFn: getOrders });
  const tablesQuery = useQuery({ queryKey: ["tables"], queryFn: getTables, enabled: hasTables });
  const menuQuery = useQuery({ queryKey: ["menu-items"], queryFn: getMenuItems, enabled: isAdmin });
  const staffQuery = useQuery({ queryKey: ["staff"], queryFn: getStaff, enabled: isAdmin });
  const salesQuery = useQuery({ queryKey: ["sales-report"], queryFn: getSalesReport, enabled: isAdmin });

  const orderCount = ordersQuery.data?.length ?? 0;
  const availableTables = tablesQuery.data?.filter((table) => table.status === "AVAILABLE").length ?? 0;
  const activeMenuItems = menuQuery.data?.filter((item) => item.isAvailable).length ?? 0;
  const metrics = isAdmin
    ? [
        { label: "Pesanan aktif", value: orderCount, to: "/admin/orders" },
        { label: "Meja tersedia", value: availableTables, to: "/admin/tables" },
        { label: "Menu tersedia", value: activeMenuItems, to: "/admin/menu" },
        { label: "Akun staf", value: staffQuery.data?.length ?? 0, to: "/admin/users" },
        { label: "Transaksi lunas", value: salesQuery.data?.orderCount ?? 0, to: "/admin/reports" }
      ]
    : role === "WAITER"
      ? [
          { label: "Meja tersedia", value: availableTables, to: "/tables" },
          { label: "Pesanan saya", value: orderCount, to: "/orders" },
          { label: "Siap disajikan", value: ordersQuery.data?.filter((order) => order.status === "READY").length ?? 0, to: "/orders" }
        ]
      : role === "CHEF"
        ? [
            { label: "Menunggu dimasak", value: ordersQuery.data?.filter((order) => order.status === "PENDING").length ?? 0, to: "/kitchen" },
            { label: "Sedang disiapkan", value: ordersQuery.data?.filter((order) => order.status === "IN_PROGRESS").length ?? 0, to: "/kitchen" }
          ]
        : [
            { label: "Menunggu pembayaran", value: orderCount, to: "/payments" }
          ];
  const hasError = ordersQuery.error || tablesQuery.error || menuQuery.error || staffQuery.error || salesQuery.error;

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-medium text-blue-700">{role}</p>
        <h1 className="mt-1 text-2xl font-bold">{roleCopy[role].title}, {user?.name}</h1>
        <p className="mt-2 text-sm text-slate-600">{roleCopy[role].description}</p>
      </header>
      {hasError && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Sebagian ringkasan gagal dimuat. Buka halaman terkait untuk mencoba kembali.</p>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" aria-label="Ringkasan">
        {metrics.map((metric) => (
          <Link key={metric.label} to={metric.to} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300">
            <p className="text-sm text-slate-500">{metric.label}</p>
            <p className="mt-2 text-2xl font-bold">{metric.value}</p>
          </Link>
        ))}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Aksi cepat</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {actions[role].map(({ label, description, to, icon: Icon }) => (
            <Link key={label} to={to} className="group rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 hover:shadow-sm">
              <div className="flex items-center justify-between">
                <Icon className="text-blue-700" size={21} aria-hidden="true" />
                <ArrowRight className="text-slate-400 transition-transform group-hover:translate-x-1" size={18} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-semibold">{label}</h3>
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
