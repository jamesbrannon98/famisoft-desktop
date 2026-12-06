import { byListOrder } from "@/data/repositories/tasksRepo";
import type { BoardStatus, Task } from "@/data/schema";
import { isHidden } from "./hiddenCompleted";

/** The board's three columns (shown tasks only, in order), plus Done's hidden tasks. */
export type BoardColumns = Record<BoardStatus, Task[]> & { hidden: Task[] };

/**
 * Sorts tasks into the board's columns, each in its drag-and-drop order. Completed tasks that
 * are hidden (by "Clear completed" or the "Hide completed tasks" setting, whose cutoff is
 * `hideBefore`) are left out of Done and listed separately.
 */
export function orderTasks(tasks: Task[], hideBefore: Date | null): BoardColumns {
  const sorted = [...tasks].sort(byListOrder);
  const inColumn = (status: BoardStatus) => sorted.filter((t) => t.boardStatus === status);
  const done = inColumn("done");
  return {
    toDo: inColumn("toDo"),
    inProgress: inColumn("inProgress"),
    done: done.filter((t) => !isHidden(t, hideBefore)),
    hidden: done.filter((t) => isHidden(t, hideBefore)),
  };
}
