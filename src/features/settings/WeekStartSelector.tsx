import { SegmentedControl, type SegmentedOption } from "@/components/SegmentedControl";
import { settingsRepo } from "@/data/repositories/settingsRepo";
import type { WeekStart } from "@/data/schema";

const options: SegmentedOption<WeekStart>[] = [
  { value: "sunday", label: "Sunday" },
  { value: "monday", label: "Monday" },
];

export function WeekStartSelector() {
  const { weekStartsOn } = settingsRepo.useSettings();
  return (
    <SegmentedControl
      label="Week starts on"
      options={options}
      value={weekStartsOn}
      onChange={(value) => void settingsRepo.update({ weekStartsOn: value })}
    />
  );
}
