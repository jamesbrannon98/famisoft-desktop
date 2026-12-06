import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { byTileOrder, projectsRepo } from "@/data/repositories/projectsRepo";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import type { Task } from "@/data/schema";

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The task to edit. The dialog shows nothing until one is given. */
  task?: Task;
}

/** Edit a task's details, or delete it. New tasks are added in the list (QuickAddRow). */
export function TaskDialog({ open, onOpenChange, task }: TaskDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {/* The content unmounts when the dialog closes, so the form starts fresh each time. */}
        {task && <TaskForm key={task.id} task={task} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function TaskForm({ task, onDone }: { task: Task; onDone: () => void }) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [projectId, setProjectId] = useState(task.projectId ?? "");
  const projects = projectsRepo.useList();
  // Active projects, plus the task's own project if it's archived, so it isn't lost.
  const projectChoices = projects
    .filter((p) => !p.archivedAt || p.id === task.projectId)
    .sort(byTileOrder);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const canSave = title.trim() !== "";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSave) return;

    const fields = {
      title: title.trim(),
      notes: notes.trim() || undefined,
      // Only a well-formed date is stored; anything else would fail to load next time.
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : undefined,
      projectId: projectId || undefined,
    };
    await tasksRepo.update(task.id, fields);
    onDone();
  }

  async function handleDelete() {
    await tasksRepo.remove(task.id);
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Edit task</DialogTitle>
        <DialogDescription className="sr-only">Change the details of this task.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-1.5">
        <Label htmlFor="task-title">Title</Label>
        <Input
          id="task-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          required
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="task-notes">Notes</Label>
        <Textarea
          id="task-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="task-due">Due date</Label>
          <Input
            id="task-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-fit"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="task-project">Project</Label>
          <NativeSelect
            id="task-project"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <NativeSelectOption value="">No project</NativeSelectOption>
            {projectChoices.map((project) => (
              <NativeSelectOption key={project.id} value={project.id}>
                {project.archivedAt ? `${project.title} (archived)` : project.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>

      <DialogFooter className="sm:justify-between">
        {confirmingDelete ? (
          <div className="flex items-center gap-2">
            <span className="text-sm">Delete this task?</span>
            <Button type="button" variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>
              Keep
            </Button>
          </div>
        ) : (
          <Button type="button" variant="destructive" onClick={() => setConfirmingDelete(true)}>
            Delete…
          </Button>
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSave}>
            Save
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
