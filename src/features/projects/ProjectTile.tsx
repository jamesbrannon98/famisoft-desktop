import { EllipsisVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BoardStatus, Project } from "@/data/schema";
import { cn } from "@/lib/utils";
import { projectColorStyles } from "./colors";

interface ProjectTileProps {
  project: Project;
  counts: Record<BoardStatus, number>;
  onOpen: (project: Project) => void;
  onEdit: (project: Project) => void;
}

export function ProjectTile({ project, counts, onOpen, onEdit }: ProjectTileProps) {
  const total = counts.toDo + counts.inProgress + counts.done;
  const percent = total === 0 ? 0 : Math.round((counts.done / total) * 100);
  const { swatch } = projectColorStyles[project.color];

  return (
    <article
      aria-label={project.title}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-lg border bg-card hover:border-foreground/25",
        project.archivedAt && "opacity-60",
      )}
    >
      <div className={cn("h-1.5", swatch)} aria-hidden="true" />
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-medium">
              <button
                type="button"
                onClick={() => onOpen(project)}
                title={`Show ${project.title} on the board`}
                className="text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
              >
                {project.title}
              </button>
            </h3>
            {project.archivedAt && <p className="text-xs text-muted-foreground">Archived</p>}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit "${project.title}"`}
            title="Edit project"
            onClick={() => onEdit(project)}
            className="relative z-10 -mt-1 -mr-2 text-muted-foreground"
          >
            <EllipsisVertical />
          </Button>
        </div>

        {project.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
        )}

        <dl className="mt-auto grid grid-cols-3 gap-2 text-center">
          <Count label="To Do" value={counts.toDo} />
          <Count label="In Progress" value={counts.inProgress} />
          <Count label="Done" value={counts.done} />
        </dl>

        <div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{total === 0 ? "No tasks yet" : "Progress"}</span>
            {total > 0 && <span className="tabular-nums">{percent}%</span>}
          </div>
          <div
            role="progressbar"
            aria-label={`${project.title} progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div className={cn("h-full", swatch)} style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>
    </article>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md bg-muted/50 px-1 py-1.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
