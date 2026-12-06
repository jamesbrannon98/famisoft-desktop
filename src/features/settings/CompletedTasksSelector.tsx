import { useState } from "react";
import { SegmentedControl, type SegmentedOption } from "@/components/SegmentedControl";
import { settingsRepo } from "@/data/repositories/settingsRepo";
import type { HideRule } from "@/features/tasks/hiddenCompleted";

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

/**
 * When completed tasks are hidden automatically, in two steps: first Never / After a while /
 * On a schedule, then (for the last two) how long or how often.
 */
export function CompletedTasksSelector() {
  const rule = settingsRepo.useSettings().hideCompletedTasks;
  const mode = modeOf(rule);

  // The detail last picked in each mode, so switching modes back and forth keeps it.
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
      />

      {mode === "after" && (
        <SegmentedControl
          label="How long after completion"
          options={afterOptions}
          value={rule as AfterRule}
          onChange={(next) => {
            setLastAfter(next);
            save(next);
          }}
        />
      )}

      {mode === "schedule" && (
        <>
          <SegmentedControl
            label="How often"
            options={scheduleOptions}
            value={rule as ScheduleRule}
            onChange={(next) => {
              setLastSchedule(next);
              save(next);
            }}
          />
          <p className="text-sm text-muted-foreground">
            Hidden at midnight, local time. Weeks start on Monday.
          </p>
        </>
      )}
    </div>
  );
}
