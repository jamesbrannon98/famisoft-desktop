import * as z from "zod/mini";

export const baseRecordSchema = z.object({
  id: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  deletedAt: z.optional(z.iso.datetime()),
});

export type BaseRecord = z.infer<typeof baseRecordSchema>;

export const boardStatuses = ["toDo", "inProgress", "done"] as const;
export type BoardStatus = (typeof boardStatuses)[number];

export const projectColors = [
  "blue",
  "teal",
  "green",
  "amber",
  "orange",
  "red",
  "pink",
  "violet",
  "slate",
] as const;
export type ProjectColor = (typeof projectColors)[number];

export const projectSchema = z.object({
  ...baseRecordSchema.shape,
  title: z.string(),
  description: z.optional(z.string()),
  color: z.enum(projectColors),
  archivedAt: z.optional(z.iso.datetime()),
  sortOrder: z.number(),
});

export type Project = z.infer<typeof projectSchema>;

export const taskSchema = z.object({
  ...baseRecordSchema.shape,
  title: z.string(),
  notes: z.optional(z.string()),
  dueDate: z.optional(z.iso.date()),
  projectId: z.optional(z.string()),
  boardStatus: z.enum(boardStatuses),
  sortOrder: z.number(),
  completedAt: z.optional(z.iso.datetime()),
  hiddenAt: z.optional(z.iso.datetime()),
});

export type Task = z.infer<typeof taskSchema>;

export const settingsSchema = z.object({
  hideCompletedTasks: z._default(
    z.enum([
      "never",
      "after1Day",
      "after7Days",
      "after30Days",
      "startOfDay",
      "startOfWeek",
      "startOfMonth",
    ]),
    "never",
  ),
  hideCompletedTasksAt: z._default(z.string().check(z.regex(/^([01]\d|2[0-3]):[0-5]\d$/)), "00:00"),
});

export type Settings = z.infer<typeof settingsSchema>;

export const CURRENT_VERSION = 4;

export const dataFileSchema = z.object({
  version: z.literal(CURRENT_VERSION),
  tasks: z._default(z.array(taskSchema), []),
  projects: z._default(z.array(projectSchema), []),
  settings: z._default(settingsSchema, () => settingsSchema.parse({})),
});

export type DataFile = z.infer<typeof dataFileSchema>;

export type AppData = Omit<DataFile, "version">;

export type CollectionName = {
  [K in keyof AppData]: AppData[K] extends BaseRecord[] ? K : never;
}[keyof AppData];

export function emptyData(): AppData {
  const { version: _version, ...data } = dataFileSchema.parse({ version: CURRENT_VERSION });
  return data;
}
