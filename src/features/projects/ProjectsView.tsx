import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { byTileOrder, projectsRepo } from "@/data/repositories/projectsRepo";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import type { BoardStatus, Project } from "@/data/schema";
import { ProjectDialog } from "./ProjectDialog";
import { ProjectTile } from "./ProjectTile";

type Counts = Record<BoardStatus, number>;

interface ProjectsViewProps {
  onOpen: (project: Project) => void;
}

export default function ProjectsView({ onOpen }: ProjectsViewProps) {
  const projects = projectsRepo.useList();
  const tasks = tasksRepo.useList();
  const [showArchived, setShowArchived] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Project | undefined>();

  const { active, archived } = useMemo(() => {
    const sorted = [...projects].sort(byTileOrder);
    return {
      active: sorted.filter((p) => !p.archivedAt),
      archived: sorted.filter((p) => p.archivedAt),
    };
  }, [projects]);

  const countsByProject = useMemo(() => {
    const counts = new Map<string, Counts>();
    for (const task of tasks) {
      if (!task.projectId) continue;
      const entry = counts.get(task.projectId) ?? { toDo: 0, inProgress: 0, done: 0 };
      entry[task.boardStatus] += 1;
      counts.set(task.projectId, entry);
    }
    return counts;
  }, [tasks]);
  const countsOf = (project: Project): Counts =>
    countsByProject.get(project.id) ?? { toDo: 0, inProgress: 0, done: 0 };

  function openNew() {
    setEditing(undefined);
    setDialogOpen(true);
  }

  function openProject(project: Project) {
    setEditing(project);
    setDialogOpen(true);
  }

  return (
    <div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
        {active.map((project) => (
          <ProjectTile
            key={project.id}
            project={project}
            counts={countsOf(project)}
            onOpen={onOpen}
            onEdit={openProject}
          />
        ))}
        <button
          type="button"
          onClick={openNew}
          className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-muted-foreground outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Plus className="size-5" aria-hidden="true" />
          New project
        </button>
      </div>

      {archived.length > 0 && (
        <div className="mt-6">
          <Button
            type="button"
            variant="link"
            size="xs"
            className="px-0 text-muted-foreground"
            aria-expanded={showArchived}
            onClick={() => setShowArchived((s) => !s)}
          >
            {showArchived ? `Hide ${archived.length} archived` : `Show ${archived.length} archived`}
          </Button>
          {showArchived && (
            <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4">
              {archived.map((project) => (
                <ProjectTile
                  key={project.id}
                  project={project}
                  counts={countsOf(project)}
                  onOpen={onOpen}
                  onEdit={openProject}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <ProjectDialog open={dialogOpen} onOpenChange={setDialogOpen} project={editing} />
    </div>
  );
}
