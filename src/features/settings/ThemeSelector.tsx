import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "@/app/theme-context";
import type { ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

const options: { value: ThemePreference; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/**
 * Segmented Light / Dark / System control. Built on native radio buttons,
 * so arrow keys move between options.
 */
export function ThemeSelector() {
  const { preference, setPreference } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex rounded-lg border bg-muted p-1"
    >
      {options.map(({ value, label, icon: Icon }) => {
        const checked = preference === value;
        return (
          <label
            key={value}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
              "has-focus-visible:ring-2 has-focus-visible:ring-ring",
              checked
                ? "bg-background font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={checked}
              onChange={() => setPreference(value)}
              className="sr-only"
            />
            <Icon className="size-4" aria-hidden />
            {label}
          </label>
        );
      })}
    </div>
  );
}
