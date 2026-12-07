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
});

export type Task = z.infer<typeof taskSchema>;

export const eventSchema = z.object({
  ...baseRecordSchema.shape,
  title: z.string(),
  description: z.optional(z.string()),
  location: z.optional(z.string()),
  color: z.optional(z.enum(projectColors)),
  allDay: z.boolean(),
  startAt: z.optional(z.iso.datetime()),
  endAt: z.optional(z.iso.datetime()),
  startDate: z.optional(z.iso.date()),
  endDate: z.optional(z.iso.date()),
  timeZone: z.string(),
  recurrence: z.optional(z.string()),
  exceptions: z.optional(z.array(z.string())),
  recurringEventId: z.optional(z.string()),
  originalStart: z.optional(z.string()),
});

export type CalendarEvent = z.infer<typeof eventSchema>;

export const weekStarts = ["sunday", "monday"] as const;
export type WeekStart = (typeof weekStarts)[number];

export const settingsSchema = z.object({
  weekStartsOn: z._default(z.enum(weekStarts), "sunday"),
});

export type Settings = z.infer<typeof settingsSchema>;

export const CURRENT_VERSION = 6;

export const dataFileSchema = z.object({
  version: z.literal(CURRENT_VERSION),
  tasks: z._default(z.array(taskSchema), []),
  projects: z._default(z.array(projectSchema), []),
  events: z._default(z.array(eventSchema), []),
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
