import { useEffect, useState } from "react";
import type { Settings, Task } from "@/data/schema";
import { startOfLocalDay, startOfLocalMonth, startOfLocalWeek } from "@/lib/dates";

export type HideRule = Settings["hideCompletedTasks"];

const DAY_MS = 24 * 60 * 60 * 1000;

function lastScheduled(startOf: (date: Date) => Date, time: string, now: Date): Date {
  const [hours, minutes] = time.split(":").map(Number);
  const at = (day: Date) =>
    new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes);

  const candidate = at(startOf(now));
  if (candidate <= now) return candidate;
  // This period's time hasn't come yet: use the previous period's.
  const dayBefore = startOf(now);
  dayBefore.setDate(dayBefore.getDate() - 1);
  return at(startOf(dayBefore));
}

export function hideCutoff(rule: HideRule, time: string, now: Date): Date | null {
  switch (rule) {
    case "never":
      return null;
    case "after1Day":
      return new Date(now.getTime() - DAY_MS);
    case "after7Days":
      return new Date(now.getTime() - 7 * DAY_MS);
    case "after30Days":
      return new Date(now.getTime() - 30 * DAY_MS);
    case "startOfDay":
      return lastScheduled(startOfLocalDay, time, now);
    case "startOfWeek":
      return lastScheduled(startOfLocalWeek, time, now);
    case "startOfMonth":
      return lastScheduled(startOfLocalMonth, time, now);
  }
}

export function isHidden(task: Task, cutoff: Date | null): boolean {
  if (!task.completedAt) return false;
  if (task.hiddenAt) return true;
  return cutoff !== null && task.completedAt < cutoff.toISOString();
}

export function useNow(everyMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}
