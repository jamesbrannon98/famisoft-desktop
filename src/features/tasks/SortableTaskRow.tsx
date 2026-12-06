import type { KeyboardEvent, PointerEventHandler } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task } from "@/data/schema";
import { TaskRow } from "./TaskRow";

/** A keyboard move: within the column (up/down) or to the neighbouring column (left/right). */
export type MoveDirection = "up" | "down" | "left" | "right";

const directionOfKey: Record<string, MoveDirection | undefined> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

interface SortableTaskRowProps {
  task: Task;
  onOpen: (task: Task) => void;
  /** Moves the task one step with Alt+arrow keys. */
  onMove: (task: Task, direction: MoveDirection) => void;
}

/**
 * A task on the board that can be dragged with the mouse (anywhere on the row), within its
 * column or into another one, or moved with Alt+arrow keys when its title is focused.
 */
export function SortableTaskRow({ task, onOpen, onMove }: SortableTaskRowProps) {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const direction = directionOfKey[event.key];
    if (!event.altKey || !direction) return;
    event.preventDefault();
    onMove(task, direction);
  }

  return (
    <TaskRow
      task={task}
      onOpen={onOpen}
      onTitleKeyDown={handleKeyDown}
      hint="Drag to move, or Alt+arrow keys"
      dragging={isDragging ? "placeholder" : undefined}
      rowProps={{
        ref: setNodeRef,
        // Only the pointer listener: keyboard moves are handled by handleKeyDown.
        onPointerDown: listeners?.onPointerDown as PointerEventHandler<HTMLLIElement> | undefined,
        style: { transform: CSS.Translate.toString(transform), transition },
      }}
    />
  );
}
