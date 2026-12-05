import { CircleCheck, Circle } from "lucide-react";
import { cn } from "cn";
import type { Task } from "@/data/schema";
import { formatPlainDate } from "@/lib/dates";

const priorityLabels: Record<number, string> = { 1: "Low", 2: "Medium", 3: "High" };

/** One task in the list. Read-only for now. */
export function TaskRow({ task }: { task: Task }) {
  const done = Boolean(task.completedAt);
  const Icon = done ? CircleCheck : Circle;
  const priority = priorityLabels[task.priority];

  return (
    <li className="flex items-center gap-3 border-b px-1 py-2.5 last:border-b-0">
      <Icon
        aria-label={done ? "Completed" : "Not completed"}
        className={cn("size-4 shrink-0", done ? "text-primary" : "text-muted-foreground")}
      />
      <span className={cn("min-w-0 flex-1 truncate", done && "text-muted-foreground line-through")}>
        {task.title}
      </span>
      {priority && <span className="shrink-0 text-xs text-muted-foreground">{priority}</span>}
      {task.dueDate && (
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {formatPlainDate(task.dueDate)}
        </span>
      )}
    </li>
  );
}
