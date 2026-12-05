import { Menu, LogOut } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { logout } from "../../features/auth/api/authApi";
import { useAuthStore } from "../../features/auth/store/authStore";
import { navigation } from "../config/roleAccess";
import { ThemeToggle } from "./ThemeToggle";

export function AppShell() {
  const [open, setOpen] = useState(false);
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const items = navigation.filter((item) => user && item.roles.includes(user.role));

  async function handleLogout() {
    try { await logout(); } finally {
      clearAuth();
      queryClient.clear();
      toast.success("You have been logged out.");
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-200 bg-white transition-transform md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <span className="text-lg font-bold text-blue-700">Staff Portal</span>
        </div>
        <nav className="space-y-1 p-3" aria-label="Main navigation">
          {items.map((item) => (
            <NavLink key={item.path} to={item.path} onClick={() => setOpen(false)} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium ${isActive ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-100"}`}>
              <item.icon size={19} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-slate-950/30 md:hidden" onClick={() => setOpen(false)} />}
      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4">
          <button className="flex h-11 w-11 items-center justify-center rounded-lg md:hidden" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu /></button>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <div className="text-right"><p className="text-sm font-semibold">{user?.name}</p><p className="text-xs text-slate-500">{user?.role}</p></div>
            <button className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200" aria-label="Logout" onClick={handleLogout}><LogOut size={18} /></button>
          </div>
        </header>
        <main className="p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
