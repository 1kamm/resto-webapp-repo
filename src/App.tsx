import { Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "./features/auth/components/LoginPage";
import { AppShell } from "./shared/components/AppShell";
import { RoleGuard } from "./shared/components/RoleGuard";
import { ErrorBoundary } from "./shared/components/ErrorBoundary";
import { WaiterOrdersPage } from "./features/orders/components/WaiterOrdersPage";
import { KitchenQueuePage } from "./features/kitchen/components/KitchenQueuePage";
import { PaymentsPage } from "./features/payments/components/PaymentsPage";
import { RoleDashboard } from "./features/dashboard/components/RoleDashboard";
import { MenuManagementPage } from "./features/admin/components/MenuManagementPage";
import { StaffManagementPage } from "./features/admin/components/StaffManagementPage";
import { TableManagementPage } from "./features/admin/components/TableManagementPage";
import { SalesReportPage } from "./features/admin/components/SalesReportPage";
import { AllOrdersPage } from "./features/admin/components/AllOrdersPage";
import { TablesPage } from "./features/tables/components/TablesPage";
import { MenuCatalogPage } from "./features/menu/components/MenuCatalogPage";

function Placeholder({ title }: { title: string }) {
  return <section className="rounded-xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-bold">{title}</h1><p className="mt-2 text-sm text-slate-500">This feature will be available in a future release.</p></section>;
}
function Forbidden() { return <section className="mx-auto max-w-lg rounded-xl border border-red-200 bg-white p-8 text-center"><p className="text-5xl">403</p><h1 className="mt-3 text-xl font-bold">Access denied</h1><p className="mt-2 text-sm text-slate-500">Your role does not have permission to access this page.</p></section>; }
function NotFound() { return <section className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center"><p className="text-5xl">404</p><h1 className="mt-3 text-xl font-bold">Page not found</h1></section>; }

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RoleGuard />}><Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<RoleDashboard />} />
          <Route path="/tables" element={<TablesPage />} />
          <Route path="/orders" element={<WaiterOrdersPage />} />
          <Route path="/orders/new" element={<WaiterOrdersPage />} />
          <Route path="/orders/:id" element={<Placeholder title="Order Detail" />} />
          <Route path="/kitchen" element={<KitchenQueuePage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/payments/:orderId" element={<Placeholder title="Payment Detail" />} />
          <Route path="/menu" element={<MenuCatalogPage />} />
          <Route path="/admin/orders" element={<AllOrdersPage />} />
          <Route path="/admin/menu" element={<MenuManagementPage />} />
          <Route path="/admin/tables" element={<TableManagementPage />} />
          <Route path="/admin/users" element={<StaffManagementPage />} />
          <Route path="/admin/reports" element={<SalesReportPage />} />
          <Route path="/403" element={<Forbidden />} />
          <Route path="*" element={<NotFound />} />
        </Route></Route>
      </Routes>
    </ErrorBoundary>
  );
}
