export type Theme = "light" | "dark";

const storageKey = "restaurant-theme";

export function getThemePreference(): Theme {
  return localStorage.getItem(storageKey) === "dark" ? "dark" : "light";
}

export function applyTheme(theme: Theme): void {
  localStorage.setItem(storageKey, theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export function initializeTheme(): void {
  document.documentElement.classList.toggle("dark", getThemePreference() === "dark");
}
