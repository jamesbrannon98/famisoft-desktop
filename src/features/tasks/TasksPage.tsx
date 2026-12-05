import { useMemo } from "react";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import { orderTasks } from "./orderTasks";
import { TaskRow } from "./TaskRow";

/** Every task on one page: open tasks first, completed tasks below them. */
export default function TasksPage() {
  const tasks = tasksRepo.useList();
  const { open, completed } = useMemo(() => orderTasks(tasks), [tasks]);

  return (
    <div className="mx-auto max-w-3xl px-8 py-6">
      <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>

      {tasks.length === 0 ? (
        <p className="mt-8 text-muted-foreground">No tasks yet.</p>
      ) : (
        <>
          <section aria-label="Open tasks" className="mt-6">
            {open.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing left to do.</p>
            ) : (
              <ul>
                {open.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </ul>
            )}
          </section>

          {completed.length > 0 && (
            <section aria-labelledby="completed-heading" className="mt-8">
              <h2 id="completed-heading" className="text-sm font-medium text-muted-foreground">
                Completed ({completed.length})
              </h2>
              <ul className="mt-2">
                {completed.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
