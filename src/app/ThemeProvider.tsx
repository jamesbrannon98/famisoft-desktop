import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  applyTheme,
  getSavedPreference,
  getSystemTheme,
  savePreference,
  systemDarkQuery,
  type ThemePreference,
} from "@/lib/theme";
import { ThemeContext } from "./theme-context";

/**
 * Keeps the app's theme applied from startup, whichever page is open.
 * The Settings page changes it through useTheme().
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(getSavedPreference);
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);
  const theme = preference === "system" ? systemTheme : preference;

  useEffect(() => {
    applyTheme(theme, preference);
  }, [theme, preference]);

  // Track the OS setting, used whenever the preference is "system".
  useEffect(() => {
    const query = window.matchMedia(systemDarkQuery);
    const onChange = () => setSystemTheme(query.matches ? "dark" : "light");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    savePreference(next);
    setPreferenceState(next);
  }, []);

  const value = useMemo(
    () => ({ theme, preference, setPreference }),
    [theme, preference, setPreference],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
