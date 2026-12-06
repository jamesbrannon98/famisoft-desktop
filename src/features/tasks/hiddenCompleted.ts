import { useEffect, useState } from "react";
import type { Settings, Task } from "@/data/schema";
import { startOfLocalDay, startOfLocalMonth, startOfLocalWeek } from "@/lib/dates";

export type HideRule = Settings["hideCompletedTasks"];

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Completed tasks finished before the returned instant are hidden, or null for "never".
 * "Start of" rules use local time: e.g. at the start of each day, anything completed
 * before midnight today is hidden.
 */
export function hideCutoff(rule: HideRule, now: Date): Date | null {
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
      return startOfLocalDay(now);
    case "startOfWeek":
      return startOfLocalWeek(now);
    case "startOfMonth":
      return startOfLocalMonth(now);
  }
}

/**
 * Whether a completed task is left out of the list: hidden by hand ("Clear completed"),
 * or older than the "Hide completed tasks" setting allows. Open tasks are never hidden.
 */
export function isHidden(task: Task, cutoff: Date | null): boolean {
  if (!task.completedAt) return false;
  if (task.hiddenAt) return true;
  return cutoff !== null && task.completedAt < cutoff.toISOString();
}

/**
 * The current time, refreshed every `everyMs`, so time-based hiding (e.g. at midnight)
 * takes effect while the page stays open. Nothing is written; the list just re-renders.
 */
export function useNow(everyMs: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}
