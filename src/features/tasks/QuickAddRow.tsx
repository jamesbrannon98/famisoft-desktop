import { useRef, useState, type KeyboardEvent } from "react";
import { Plus } from "lucide-react";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import type { BoardStatus } from "@/data/schema";
import { InlineTextField } from "./InlineTextField";

/**
 * The last row of a board column (To Do or In Progress). Click "Add task", type a title, then
 * press Enter to add it and start the next one, or click elsewhere to add it and stop.
 * Esc discards what was typed. New tasks go to the bottom of the column (and into the
 * project the board is filtered to, if any).
 */
export function QuickAddRow({
  status,
  projectId,
}: {
  status: Exclude<BoardStatus, "done">;
  /** New tasks join this project (set while the board is filtered to it). */
  projectId?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  /** Set by Esc, so the blur that follows doesn't save what was discarded. */
  const discarding = useRef(false);

  function save() {
    const trimmed = title.trim();
    if (trimmed) void tasksRepo.createAtEnd({ title: trimmed, projectId }, status);
    setTitle("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      save();
    } else if (event.key === "Escape") {
      discarding.current = true;
      setTitle("");
      setAdding(false);
    }
  }

  function handleBlur() {
    if (!discarding.current) save();
    discarding.current = false;
    setAdding(false);
  }

  if (adding) {
    return (
      // Laid out like a task row, so the new task appears exactly where it was typed.
      <li className="flex items-center px-1">
        <InlineTextField
          aria-label="New task title"
          placeholder="Task name"
          hint="Enter to add · Esc to cancel"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          autoFocus
        />
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => {
          discarding.current = false;
          setAdding(true);
        }}
        className="flex w-full items-center gap-2 rounded-md px-2 py-2.5 text-left text-muted-foreground outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Plus className="size-4 shrink-0" aria-hidden="true" />
        Add task
      </button>
    </li>
  );
}
