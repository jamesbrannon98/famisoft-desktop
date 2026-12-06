import { lazy, Suspense, useMemo, useState } from "react";
import { LayoutGrid, SquareKanban } from "lucide-react";
import { useSearchParams } from "react-router";
import { SegmentedControl, type SegmentedOption } from "@/components/SegmentedControl";
import { Button } from "@/components/ui/button";
import { projectsRepo } from "@/data/repositories/projectsRepo";
import { settingsRepo } from "@/data/repositories/settingsRepo";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import type { Project, Task } from "@/data/schema";
import { projectColorStyles } from "@/features/projects/colors";
import { cn } from "@/lib/utils";
import { Board } from "./Board";
import { hideCutoff, useNow } from "./hiddenCompleted";
import { orderTasks } from "./orderTasks";
import { ProjectLabelsContext } from "./projectLabelsContext";
import { TaskDialog } from "./TaskDialog";

// Loaded the first time the Projects view is opened (performance budget, PLAN.md §3).
const ProjectsView = lazy(() => import("@/features/projects/ProjectsView"));

type View = "board" | "projects";

const viewOptions: SegmentedOption<View>[] = [
  { value: "board", label: "Board", icon: SquareKanban },
  { value: "projects", label: "Projects", icon: LayoutGrid },
];

/** Re-check time-based hiding this often, so e.g. "start of each day" applies soon after midnight. */
const REFRESH_EVERY_MS = 10 * 60 * 1000;

/**
 * The Tasks page: the board (every task in To Do, In Progress or Done) or the project tiles.
 * What's showing is kept in the address, so it survives leaving and coming back:
 * `?view=projects` for the tiles, `?project=<id>` for the board filtered to one project.
 */
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view: View = searchParams.get("view") === "projects" ? "projects" : "board";

  const projects = projectsRepo.useList();
  const projectsById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  // A filter for a project that no longer exists (e.g. deleted) is ignored.
  const filterProject = projectsById.get(searchParams.get("project") ?? "");

  function setView(next: View) {
    // Switching views clears the project filter.
    setSearchParams(next === "projects" ? { view: "projects" } : {}, { replace: true });
  }

  return (
    <div className="mx-auto max-w-6xl px-8 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
        <SegmentedControl label="View" options={viewOptions} value={view} onChange={setView} />
      </div>

      {view === "board" && filterProject && (
        <ProjectFilterBar project={filterProject} onClear={() => setView("board")} />
      )}

      <div className="mt-6">
        {view === "board" ? (
          <ProjectLabelsContext value={{ projectsById, hideFor: filterProject?.id }}>
            <BoardView projectsById={projectsById} filterProject={filterProject} />
          </ProjectLabelsContext>
        ) : (
          <Suspense fallback={null}>
            <ProjectsView onOpen={(project) => setSearchParams({ project: project.id })} />
          </Suspense>
        )}
      </div>
    </div>
  );
}

/** Says which project the board is showing, with a way back to all tasks. */
function ProjectFilterBar({ project, onClear }: { project: Project; onClear: () => void }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">Showing</span>
      <span className="inline-flex items-center gap-1.5 font-medium">
        <span
          className={cn("size-2.5 rounded-full", projectColorStyles[project.color].swatch)}
          aria-hidden="true"
        />
        {project.title}
      </span>
      {project.archivedAt && <span className="text-muted-foreground">(archived)</span>}
      <Button type="button" variant="link" size="xs" onClick={onClear}>
        Show all tasks
      </Button>
    </div>
  );
}

interface BoardViewProps {
  projectsById: Map<string, Project>;
  /** Show only this project's tasks. Without it, every task except archived projects'. */
  filterProject?: Project;
}

/** The board: To Do, In Progress and Done. */
function BoardView({ projectsById, filterProject }: BoardViewProps) {
  const tasks = tasksRepo.useList();
  const hideRule = settingsRepo.useSettings().hideCompletedTasks;
  const now = useNow(REFRESH_EVERY_MS);

  const columns = useMemo(() => {
    const shown = filterProject
      ? tasks.filter((t) => t.projectId === filterProject.id)
      : // Archived projects' tasks leave the board until the project is unarchived.
        tasks.filter((t) => !t.projectId || !projectsById.get(t.projectId)?.archivedAt);
    return orderTasks(shown, hideCutoff(hideRule, now));
  }, [tasks, projectsById, filterProject, hideRule, now]);

  const [dialogOpen, setDialogOpen] = useState(false);
  /** The task in the edit dialog. Kept after closing, so the dialog can animate out. */
  const [editing, setEditing] = useState<Task | undefined>();

  function openTask(task: Task) {
    setEditing(task);
    setDialogOpen(true);
  }

  return (
    <>
      <Board columns={columns} onOpen={openTask} projectId={filterProject?.id} />
      <TaskDialog open={dialogOpen} onOpenChange={setDialogOpen} task={editing} />
    </>
  );
}
