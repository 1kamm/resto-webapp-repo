import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { login, loginSchema, type LoginInput } from "../api/authApi";
import { useAuthStore } from "../store/authStore";
import { ThemeToggle } from "../../../shared/components/ThemeToggle";

export function LoginPage() {
  const navigate = useNavigate();
  const { token, setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const showDemoCredentials = import.meta.env.DEV ||
    import.meta.env.VITE_SHOW_DEMO_CREDENTIALS === "true";
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" }
  });

  if (token) return <Navigate to="/dashboard" replace />;

  async function onSubmit(input: LoginInput) {
    setLoading(true);
    setError("");
    try {
      const result = await login(input);
      setAuth(result.token, result.user);
      toast.success("You have successfully signed in.");
      navigate("/dashboard", { replace: true });
    } catch (submitError: unknown) {
      const message = axios.isAxiosError<{ message?: string }>(submitError)
        ? submitError.response?.data?.message
        : undefined;
      setError(message ?? "The email or password is incorrect.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="fixed right-4 top-4">
        <ThemeToggle />
      </div>
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="mb-7">
          <p className="mb-2 text-sm font-semibold text-blue-600">Restaurant Staff</p>
          <h1 className="text-2xl font-bold text-slate-950">Sign in to your account</h1>
        </div>
        <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <div>
            <label className="mb-2 block text-sm font-medium" htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" className="h-12 w-full rounded-lg border border-slate-300 px-3 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100" {...form.register("email")} />
            {form.formState.errors.email && <p className="mt-1 text-sm text-red-600">{form.formState.errors.email.message}</p>}
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium" htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" className="h-12 w-full rounded-lg border border-slate-300 px-3 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100" {...form.register("password")} />
            {form.formState.errors.password && <p className="mt-1 text-sm text-red-600">{form.formState.errors.password.message}</p>}
          </div>
          {error && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <button disabled={loading} className="h-12 w-full rounded-lg bg-blue-600 px-4 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60" type="submit">
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
        {showDemoCredentials && (
          <details className="mt-6 rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
            <summary className="cursor-pointer font-semibold">Demo accounts by role</summary>
            <ul className="mt-2 space-y-1">
              <li>Admin: admin@restaurant.id / admin123</li>
              <li>Waiter: waiter@restaurant.id / waiter123</li>
              <li>Chef: chef@restaurant.id / chef1234</li>
              <li>Cashier: cashier@restaurant.id / cashier123</li>
            </ul>
          </details>
        )}
      </section>
    </main>
  );
}
