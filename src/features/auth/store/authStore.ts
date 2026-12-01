import { create } from "zustand";
import type { User } from "../../../shared/types/domain";

interface AuthState {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: localStorage.getItem("staff_token"),
  user: JSON.parse(localStorage.getItem("staff_user") ?? "null") as User | null,
  setAuth: (token, user) => {
    localStorage.setItem("staff_token", token);
    localStorage.setItem("staff_user", JSON.stringify(user));
    set({ token, user });
  },
  clearAuth: () => {
    localStorage.removeItem("staff_token");
    localStorage.removeItem("staff_user");
    set({ token: null, user: null });
  }
}));
