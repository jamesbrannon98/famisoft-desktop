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
import { projectsRepo } from "@/data/repositories/projectsRepo";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import { projectColors, type Project, type ProjectColor } from "@/data/schema";
import { cn } from "@/lib/utils";
import { projectColorStyles } from "./colors";

interface ProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project;
}

export function ProjectDialog({ open, onOpenChange, project }: ProjectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <ProjectForm
          key={project?.id ?? "new"}
          project={project}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ProjectForm({ project, onDone }: { project?: Project; onDone: () => void }) {
  const [title, setTitle] = useState(project?.title ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState<ProjectColor>(project?.color ?? "blue");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const canSave = title.trim() !== "";
  const tasks = tasksRepo.useList();
  const taskCount = project ? tasks.filter((t) => t.projectId === project.id).length : 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    const fields = { title: title.trim(), description: description.trim() || undefined, color };
    if (project) await projectsRepo.update(project.id, fields);
    else await projectsRepo.createAtEnd(fields);
    onDone();
  }

  async function handleDelete() {
    if (!project) return;
    await projectsRepo.removeWithTasks(project.id);
    onDone();
  }

  async function toggleArchived() {
    if (!project) return;
    await projectsRepo.setArchived(project.id, !project.archivedAt);
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
        <DialogDescription className="sr-only">
          {project ? "Change this project's details." : "Add a project."}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-1.5">
        <Label htmlFor="project-title">Name</Label>
        <Input
          id="project-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          required
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="project-description">Description</Label>
        <Textarea
          id="project-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </div>

      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm leading-none font-medium">Color</legend>
        <div className="flex flex-wrap gap-2">
          {projectColors.map((value) => {
            const { label, swatch } = projectColorStyles[value];
            return (
              <label
                key={value}
                title={label}
                className={cn(
                  "size-7 cursor-pointer rounded-full ring-offset-2 ring-offset-background has-checked:ring-2 has-checked:ring-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring",
                  swatch,
                )}
              >
                <input
                  type="radio"
                  name="project-color"
                  value={value}
                  checked={color === value}
                  onChange={() => setColor(value)}
                  className="sr-only"
                  aria-label={label}
                />
              </label>
            );
          })}
        </div>
      </fieldset>

      <DialogFooter className="sm:justify-between">
        {!project ? (
          <span />
        ) : confirmingDelete ? (
          <div className="flex items-center gap-2">
            <span className="text-sm">
              {taskCount === 0
                ? "Delete this project?"
                : `Delete this project and its ${taskCount} ${taskCount === 1 ? "task" : "tasks"}?`}
            </span>
            <Button type="button" variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>
              Keep
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={toggleArchived}>
              {project.archivedAt ? "Unarchive" : "Archive"}
            </Button>
            <Button type="button" variant="destructive" onClick={() => setConfirmingDelete(true)}>
              Delete…
            </Button>
          </div>
        )}
        <div className={cn("flex gap-2", confirmingDelete && "hidden")}>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSave}>
            {project ? "Save" : "Create project"}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
