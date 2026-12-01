import { Route, Routes } from "react-router-dom";
import { LoginPage } from "./features/auth/components/LoginPage";
import { AppShell } from "./shared/components/AppShell";
import { RoleGuard } from "./shared/components/RoleGuard";
import { ErrorBoundary } from "./shared/components/ErrorBoundary";
import { useAuthStore } from "./features/auth/store/authStore";

function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const cards: Record<string, string[]> = {
    ADMIN: ["Menu management", "Staff accounts", "Table management", "Sales reports"],
    WAITER: ["Available tables", "Create and manage orders", "Ready order notifications"],
    CHEF: ["Kitchen queue", "Order preparation", "Menu availability"],
    CASHIER: ["Served orders", "Payment processing", "Printed receipts"]
  };
  return (
    <div>
      <p className="text-sm font-medium text-blue-700">Dashboard</p>
      <h1 className="mt-1 text-2xl font-bold">Selamat datang, {user?.name}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(cards[user?.role ?? "WAITER"] ?? []).map((card) => <section key={card} className="min-h-32 rounded-xl border border-slate-200 bg-white p-5"><h2 className="font-semibold">{card}</h2><p className="mt-2 text-sm text-slate-500">Akses sesuai peran Anda.</p></section>)}
      </div>
    </div>
  );
}

function Placeholder({ title }: { title: string }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-bold">{title}</h1><p className="mt-2 text-sm text-slate-500">Fitur tersedia pada fase implementasi berikutnya.</p></section>;
}
function Forbidden() { return <section className="mx-auto max-w-lg rounded-xl border border-red-200 bg-white p-8 text-center"><p className="text-5xl">403</p><h1 className="mt-3 text-xl font-bold">Akses ditolak</h1><p className="mt-2 text-sm text-slate-500">Peran Anda tidak memiliki akses ke halaman ini.</p></section>; }
function NotFound() { return <section className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center"><p className="text-5xl">404</p><h1 className="mt-3 text-xl font-bold">Halaman tidak ditemukan</h1></section>; }

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RoleGuard />}><Route element={<AppShell />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/tables" element={<Placeholder title="Tables" />} />
          <Route path="/orders" element={<Placeholder title="My Orders" />} />
          <Route path="/orders/new" element={<Placeholder title="Create Order" />} />
          <Route path="/orders/:id" element={<Placeholder title="Order Detail" />} />
          <Route path="/kitchen" element={<Placeholder title="Kitchen Queue" />} />
          <Route path="/payments" element={<Placeholder title="Payments" />} />
          <Route path="/payments/:orderId" element={<Placeholder title="Payment Detail" />} />
          <Route path="/menu" element={<Placeholder title="Menu" />} />
          <Route path="/admin/orders" element={<Placeholder title="All Orders" />} />
          <Route path="/admin/menu" element={<Placeholder title="Menu Management" />} />
          <Route path="/admin/tables" element={<Placeholder title="Table Management" />} />
          <Route path="/admin/users" element={<Placeholder title="Staff Accounts" />} />
          <Route path="/admin/reports" element={<Placeholder title="Sales Reports" />} />
          <Route path="/403" element={<Forbidden />} />
          <Route path="*" element={<NotFound />} />
        </Route></Route>
      </Routes>
    </ErrorBoundary>
  );
}
