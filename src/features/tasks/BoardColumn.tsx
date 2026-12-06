import type { ReactNode } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { BoardStatus, Task } from "@/data/schema";
import { SortableTaskRow, type MoveDirection } from "./SortableTaskRow";

interface BoardColumnProps {
  status: BoardStatus;
  title: string;
  /** The column's tasks, in order (during a drag, the order being previewed). */
  tasks: Task[];
  onOpen: (task: Task) => void;
  onMove: (task: Task, direction: MoveDirection) => void;
  /** Shown at the right of the header, e.g. "Clear completed". */
  headerAction?: ReactNode;
  /** The last row of the list, e.g. the Add task row. */
  lastRow?: ReactNode;
  /** Shown under the list, e.g. the hidden tasks toggle. */
  footer?: ReactNode;
}

/** One column of the board: a header with the count, then its task rows. */
export function BoardColumn({
  status,
  title,
  tasks,
  onOpen,
  onMove,
  headerAction,
  lastRow,
  footer,
}: BoardColumnProps) {
  // The list itself is a drop target, so a task can be dropped into an empty column.
  const { setNodeRef } = useDroppable({ id: status });
  const headingId = `column-${status}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col rounded-lg border bg-card">
      <header className="flex min-h-11 items-center justify-between gap-2 border-b px-3 py-2">
        <h2 id={headingId} className="text-sm font-medium">
          {title} <span className="font-normal text-muted-foreground">{tasks.length}</span>
        </h2>
        {headerAction}
      </header>
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="min-h-24 flex-1 p-1">
          {tasks.map((task) => (
            <SortableTaskRow key={task.id} task={task} onOpen={onOpen} onMove={onMove} />
          ))}
          {lastRow}
        </ul>
      </SortableContext>
      {footer}
    </section>
  );
}
