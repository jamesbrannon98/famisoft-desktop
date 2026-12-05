import type { Task } from "@/data/schema";

/**
 * Splits tasks into open and completed. Open tasks stay in the order they were added;
 * completed tasks show the most recently completed first.
 */
export function orderTasks(tasks: Task[]): { open: Task[]; completed: Task[] } {
  const open = tasks
    .filter((t) => !t.completedAt)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const completed = tasks
    .filter((t) => t.completedAt)
    .sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  return { open, completed };
}
