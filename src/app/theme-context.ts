import { createContext, useContext } from "react";
import type { Theme, ThemePreference } from "@/lib/theme";

export interface ThemeContextValue {
  /** The theme currently shown. */
  theme: Theme;
  /** What the user chose in Settings. */
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside <ThemeProvider>");
  return value;
}
