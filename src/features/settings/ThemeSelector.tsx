import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/app/theme-context";
import { SegmentedControl, type SegmentedOption } from "@/components/SegmentedControl";
import type { ThemePreference } from "@/lib/theme";
import { settingsControlWidth } from "./controlWidth";

const options: SegmentedOption<ThemePreference>[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

export function ThemeSelector() {
  const { preference, setPreference } = useTheme();
  return (
    <SegmentedControl
      label="Theme"
      options={options}
      value={preference}
      onChange={setPreference}
      className={settingsControlWidth}
    />
  );
}
