import { useId, useState } from "react";
import { SegmentedControl, type SegmentedOption } from "@/components/SegmentedControl";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { settingsRepo } from "@/data/repositories/settingsRepo";
import type { HideRule } from "@/features/tasks/hiddenCompleted";
import { settingsControlWidth } from "./controlWidth";

type Mode = "never" | "after" | "schedule";
type AfterRule = Extract<HideRule, `after${string}`>;
type ScheduleRule = Extract<HideRule, `startOf${string}`>;

const modeOptions: SegmentedOption<Mode>[] = [
  { value: "never", label: "Never" },
  { value: "after", label: "After a while" },
  { value: "schedule", label: "On a schedule" },
];

const afterOptions: SegmentedOption<AfterRule>[] = [
  { value: "after1Day", label: "1 day" },
  { value: "after7Days", label: "7 days" },
  { value: "after30Days", label: "30 days" },
];

const scheduleOptions: SegmentedOption<ScheduleRule>[] = [
  { value: "startOfDay", label: "Each day" },
  { value: "startOfWeek", label: "Each week" },
  { value: "startOfMonth", label: "Each month" },
];

function modeOf(rule: HideRule): Mode {
  if (rule === "never") return "never";
  return rule.startsWith("after") ? "after" : "schedule";
}

export function CompletedTasksSelector() {
  const { hideCompletedTasks: rule, hideCompletedTasksAt: time } = settingsRepo.useSettings();
  const timeId = useId();
  const mode = modeOf(rule);

  const [lastAfter, setLastAfter] = useState<AfterRule>(
    mode === "after" ? (rule as AfterRule) : "after7Days",
  );
  const [lastSchedule, setLastSchedule] = useState<ScheduleRule>(
    mode === "schedule" ? (rule as ScheduleRule) : "startOfDay",
  );

  function save(next: HideRule) {
    void settingsRepo.update({ hideCompletedTasks: next });
  }

  function chooseMode(next: Mode) {
    if (next === "never") save("never");
    else if (next === "after") save(lastAfter);
    else save(lastSchedule);
  }

  return (
    <div className="grid justify-items-start gap-3">
      <SegmentedControl
        label="Hide completed tasks"
        options={modeOptions}
        value={mode}
        onChange={chooseMode}
        className={settingsControlWidth}
      />

      {mode === "after" && (
        <SegmentedControl
          label="How long after completion"
          options={afterOptions}
          className={settingsControlWidth}
          value={rule as AfterRule}
          onChange={(next) => {
            setLastAfter(next);
            save(next);
          }}
        />
      )}

      {mode === "schedule" && (
        <div className="flex items-stretch gap-3">
          <SegmentedControl
            label="How often"
            options={scheduleOptions}
            className={settingsControlWidth}
            value={rule as ScheduleRule}
            onChange={(next) => {
              setLastSchedule(next);
              save(next);
            }}
          />
          <Label htmlFor={timeId}>at</Label>
          <Input
            id={timeId}
            type="time"
            required
            value={time}
            onChange={(e) => {
              if (e.target.value)
                void settingsRepo.update({ hideCompletedTasksAt: e.target.value });
            }}
            className="h-auto w-auto"
          />
        </div>
      )}
    </div>
  );
}
