import { getCurrentWindow } from "@tauri-apps/api/window";

export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

/**
 * The theme is a display preference, so it's kept in the webview's
 * localStorage. That can be read synchronously before the first paint (see the script
 * in index.html, which uses the same key). "system" is stored as no value at all.
 */
const STORAGE_KEY = "famisoft-theme";

export function getSavedPreference(): ThemePreference {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === "light" || value === "dark" ? value : "system";
}

export function savePreference(preference: ThemePreference): void {
  if (preference === "system") localStorage.removeItem(STORAGE_KEY);
  else localStorage.setItem(STORAGE_KEY, preference);
}

export const systemDarkQuery = "(prefers-color-scheme: dark)";

export function getSystemTheme(): Theme {
  return window.matchMedia(systemDarkQuery).matches ? "dark" : "light";
}

/** Applies the theme to the page and to the native window frame (title bar). */
export function applyTheme(theme: Theme, preference: ThemePreference): void {
  document.documentElement.classList.toggle("dark", theme === "dark");

  // null lets the window frame follow the OS setting.
  try {
    getCurrentWindow()
      .setTheme(preference === "system" ? null : theme)
      .catch(() => {});
  } catch {
    // Not running inside Tauri (e.g. a plain browser): no native window to update.
  }
}
