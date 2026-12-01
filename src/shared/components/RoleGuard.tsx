import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../features/auth/store/authStore";
import { routeRoles } from "../config/roleAccess";

export function RoleGuard() {
  const { user, token } = useAuthStore();
  const location = useLocation();
  if (!token || !user) return <Navigate to="/login" replace state={{ from: location }} />;

  const dynamicMatch = Object.keys(routeRoles).find((path) =>
    location.pathname === path || (path === "/orders" && location.pathname.startsWith("/orders/")) ||
    (path === "/payments" && location.pathname.startsWith("/payments/"))
  );
  if (dynamicMatch) {
    const allowed = routeRoles[dynamicMatch];
    if (allowed && !allowed.includes(user.role)) return <Navigate to="/403" replace />;
  }
  return <Outlet />;
}
