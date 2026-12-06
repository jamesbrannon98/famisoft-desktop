import { nowIso } from "@/lib/dates";
import type { BoardStatus, Task } from "../schema";
import { createRepository, type EditableFields } from "./createRepository";

const base = createRepository<Task>("tasks");

export function byListOrder(a: Task, b: Task): number {
  return a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt);
}

function statusChanges(task: Task, status: BoardStatus): Partial<EditableFields<Task>> {
  if (status === "done") {
    return task.completedAt
      ? { boardStatus: status }
      : { boardStatus: status, completedAt: nowIso() };
  }
  return { boardStatus: status, completedAt: undefined, hiddenAt: undefined };
}

async function edgeOrder(id: string, status: BoardStatus, edge: "first" | "last"): Promise<number> {
  const others = (await base.list()).filter((t) => t.boardStatus === status && t.id !== id);
  if (others.length === 0) return 0;
  const orders = others.map((t) => t.sortOrder);
  return edge === "first" ? Math.min(...orders) - 1 : Math.floor(Math.max(...orders)) + 1;
}

export function isClearableHistory(task: Task): boolean {
  return Boolean(task.completedAt) && !task.projectId;
}

export const tasksRepo = {
  ...base,

  async createAtEnd(
    fields: Omit<EditableFields<Task>, "sortOrder" | "boardStatus">,
    status: Exclude<BoardStatus, "done"> = "toDo",
  ): Promise<Task> {
    const sortOrder = await edgeOrder("", status, "last");
    return base.create({ ...fields, boardStatus: status, sortOrder });
  },

  async moveToEdge(id: string, status: BoardStatus): Promise<Task> {
    const task = await base.get(id);
    if (!task) throw new Error(`No task with id ${id}.`);
    const sortOrder = await edgeOrder(id, status, status === "done" ? "first" : "last");
    return base.update(id, { ...statusChanges(task, status), sortOrder });
  },

  async moveTo(id: string, status: BoardStatus, orderedIds: string[]): Promise<void> {
    const byId = new Map((await base.list()).map((t) => [t.id, t]));
    const task = byId.get(id);
    const index = orderedIds.indexOf(id);
    if (!task || index === -1) return;

    const before = byId.get(orderedIds[index - 1]);
    const after = byId.get(orderedIds[index + 1]);
    let sortOrder: number;
    if (!before && !after) sortOrder = 0;
    else if (!before) sortOrder = after!.sortOrder - 1;
    else if (!after) sortOrder = before.sortOrder + 1;
    else sortOrder = (before.sortOrder + after.sortOrder) / 2;

    const fitsBetween =
      (!before || sortOrder > before.sortOrder) && (!after || sortOrder < after.sortOrder);
    if (fitsBetween) {
      await base.update(id, { ...statusChanges(task, status), sortOrder });
      return;
    }

    await base.update(id, statusChanges(task, status));
    for (const [position, otherId] of orderedIds.entries()) {
      if (byId.get(otherId)?.sortOrder !== position || otherId === id) {
        await base.update(otherId, { sortOrder: position });
      }
    }
  },

  async hideCompleted(): Promise<void> {
    const tasks = await base.list();
    const ids = tasks.filter((t) => t.completedAt && !t.hiddenAt).map((t) => t.id);
    await base.updateMany(ids, { hiddenAt: nowIso() });
  },

  async deleteCompleted(): Promise<void> {
    const tasks = await base.list();
    await base.removeMany(tasks.filter(isClearableHistory).map((t) => t.id));
  },
};
