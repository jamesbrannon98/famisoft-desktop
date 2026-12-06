import { useContext } from "react";
import { cn } from "@/lib/utils";
import { projectColorStyles } from "@/features/projects/colors";
import { ProjectLabelsContext } from "./projectLabelsContext";

/** A small label with the project's color and name, shown on a task row. */
export function ProjectLabel({ projectId }: { projectId?: string }) {
  const { projectsById, hideFor } = useContext(ProjectLabelsContext);
  const project = projectId && projectId !== hideFor ? projectsById.get(projectId) : undefined;
  if (!project) return null;

  return (
    <span
      title={project.title}
      className="inline-flex max-w-28 shrink-0 items-center gap-1 rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
    >
      <span
        className={cn("size-2 shrink-0 rounded-full", projectColorStyles[project.color].swatch)}
        aria-hidden="true"
      />
      <span className="truncate">{project.title}</span>
    </span>
  );
}
