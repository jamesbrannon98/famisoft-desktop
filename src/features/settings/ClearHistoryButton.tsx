import { useState } from "react";
import { Button } from "@/components/ui/button";
import { isClearableHistory, tasksRepo } from "@/data/repositories/tasksRepo";

/**
 * Deletes every completed task that isn't in a project, including hidden ones, after a
 * confirmation in place. Open tasks and project tasks aren't touched.
 */
export function ClearHistoryButton() {
  const tasks = tasksRepo.useList();
  const count = tasks.filter(isClearableHistory).length;
  const [confirming, setConfirming] = useState(false);

  if (count === 0) {
    return <span className="text-sm text-muted-foreground">No completed tasks</span>;
  }

  if (!confirming) {
    return (
      <Button type="button" variant="outline" onClick={() => setConfirming(true)}>
        Clear history…
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm">
        Delete {count} completed {count === 1 ? "task" : "tasks"}?
      </span>
      <Button
        type="button"
        variant="destructive"
        autoFocus
        onClick={() => {
          setConfirming(false);
          void tasksRepo.deleteCompleted();
        }}
      >
        Delete
      </Button>
      <Button type="button" variant="ghost" onClick={() => setConfirming(false)}>
        Cancel
      </Button>
    </div>
  );
}
