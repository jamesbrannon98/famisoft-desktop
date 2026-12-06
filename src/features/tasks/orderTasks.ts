import { byListOrder } from "@/data/repositories/tasksRepo";
import type { BoardStatus, Task } from "@/data/schema";

export type BoardColumns = Record<BoardStatus, Task[]>;

export function orderTasks(tasks: Task[]): BoardColumns {
  const sorted = [...tasks].sort(byListOrder);
  const inColumn = (status: BoardStatus) => sorted.filter((t) => t.boardStatus === status);
  return { toDo: inColumn("toDo"), inProgress: inColumn("inProgress"), done: inColumn("done") };
}
