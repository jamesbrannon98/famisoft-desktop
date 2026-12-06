import { useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { EllipsisVertical, X } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import type { Task } from "@/data/schema";
import { formatPlainDate } from "@/lib/dates";
import { InlineTextField, TITLE_LAYOUT } from "./InlineTextField";
import { ProjectLabel } from "./ProjectLabel";

interface TaskRowProps {
  task: Task;
  /** Called by the ⋯ button, to open the task's details for editing. */
  onOpen: (task: Task) => void;
  /** Extra props for the row element, used by SortableTaskRow for dragging. */
  rowProps?: ComponentProps<"li">;
  /** Extra key handling on the title, used by SortableTaskRow for Alt+Up/Down. */
  onTitleKeyDown?: (event: KeyboardEvent<HTMLButtonElement>) => void;
  /** Extra tooltip text for the title, e.g. a keyboard hint. */
  hint?: string;
  /**
   * How the row looks during a drag: "overlay" is the copy that follows the pointer (solid and
   * raised); "placeholder" is the faded row that shows where it will land.
   */
  dragging?: "overlay" | "placeholder";
}

/**
 * One task on the board. Double-clicking the title renames it in place, ⋮ opens the details
 * dialog, and × deletes it right away. Tasks are completed by moving them to Done.
 */
export function TaskRow({ task, onOpen, rowProps, onTitleKeyDown, hint, dragging }: TaskRowProps) {
  const done = Boolean(task.completedAt);

  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState("");
  const titleRef = useRef<HTMLButtonElement>(null);
  /** Set when renaming ends by key (Enter/Esc), so the blur that follows does nothing. */
  const finishedByKey = useRef(false);

  function startRenaming() {
    finishedByKey.current = false;
    setDraft(task.title);
    setRenaming(true);
  }

  function finishRenaming(save: boolean) {
    const title = draft.trim();
    // An empty title isn't saved: the task keeps its old one.
    if (save && title && title !== task.title) void tasksRepo.update(task.id, { title });
    setRenaming(false);
  }

  function handleTitleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault();
      startRenaming();
      return;
    }
    onTitleKeyDown?.(event);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    finishedByKey.current = true;
    finishRenaming(event.key === "Enter");
    // Back to the title, so keyboard users don't lose their place.
    requestAnimationFrame(() => titleRef.current?.focus());
  }

  function handleInputBlur() {
    if (!finishedByKey.current) finishRenaming(true);
    finishedByKey.current = false;
  }

  const dueDate = task.dueDate && (
    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
      {formatPlainDate(task.dueDate)}
    </span>
  );

  return (
    <li
      {...rowProps}
      className={cn(
        "flex items-center gap-3 border-b px-1 last:border-b-0",
        // Highlight on hover, so it's clear the row can be clicked and dragged.
        dragging === "overlay" && "rounded-md bg-muted shadow-sm",
        dragging === "placeholder" && "opacity-40",
        !dragging && "hover:bg-muted/50",
        rowProps?.className,
      )}
    >
      {renaming ? (
        <InlineTextField
          aria-label="Task title"
          hint="Enter to save · Esc to cancel"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleInputKeyDown}
          onBlur={handleInputBlur}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
        />
      ) : (
        <button
          ref={titleRef}
          // Lets the board put focus back on this task after a keyboard move re-creates the row.
          data-task-title={task.id}
          type="button"
          onDoubleClick={startRenaming}
          onKeyDown={handleTitleKeyDown}
          title={["Double-click to rename", hint].filter(Boolean).join(" · ")}
          className={cn(
            TITLE_LAYOUT,
            "cursor-default text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          )}
        >
          <span
            className={cn("min-w-0 flex-1 truncate", done && "text-muted-foreground line-through")}
          >
            {task.title}
          </span>
          <ProjectLabel projectId={task.projectId} />
          {dueDate}
        </button>
      )}

      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Edit details of "${task.title}"`}
          title="Edit details"
          onClick={() => onOpen(task)}
          className="text-muted-foreground"
        >
          <EllipsisVertical />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Delete "${task.title}"`}
          title="Delete"
          onClick={() => void tasksRepo.remove(task.id)}
          className="text-muted-foreground hover:text-destructive"
        >
          <X />
        </Button>
      </div>
    </li>
  );
}
