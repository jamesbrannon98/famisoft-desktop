import { nowIso } from "@/lib/dates";
import type { Project } from "../schema";
import { createRepository, type EditableFields } from "./createRepository";
import { tasksRepo } from "./tasksRepo";

const base = createRepository<Project>("projects");

export function byTileOrder(a: Project, b: Project): number {
  return a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt);
}

export const projectsRepo = {
  ...base,

  async createAtEnd(fields: Omit<EditableFields<Project>, "sortOrder">): Promise<Project> {
    const projects = await base.list();
    const last = Math.max(-1, ...projects.map((p) => p.sortOrder));
    return base.create({ ...fields, sortOrder: Math.floor(last) + 1 });
  },

  async removeWithTasks(id: string): Promise<void> {
    const tasks = await tasksRepo.list();
    await tasksRepo.removeMany(tasks.filter((t) => t.projectId === id).map((t) => t.id));
    await base.remove(id);
  },

  async setArchived(id: string, archived: boolean): Promise<Project> {
    return base.update(id, { archivedAt: archived ? nowIso() : undefined });
  },
};
