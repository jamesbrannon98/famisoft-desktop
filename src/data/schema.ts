import * as z from "zod/mini";

/** Fields every record has. Set by the repositories, never by the UI. */
export const baseRecordSchema = z.object({
  id: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  /** Set when the record is deleted. Deleted records stay in the file but are hidden. */
  deletedAt: z.optional(z.iso.datetime()),
});

export type BaseRecord = z.infer<typeof baseRecordSchema>;

/** The version of the data file this build of the app writes. */
export const CURRENT_VERSION = 1;

/**
 * The whole data file. Each module adds its collection here as an array of records,
 * for example `tasks: z.array(taskSchema).default([])`.
 *
 * Changing the shape of existing data means bumping CURRENT_VERSION and adding an
 * upgrade function in upgrades.ts, so older files still load.
 */
export const dataFileSchema = z.object({
  version: z.literal(CURRENT_VERSION),
});

export type DataFile = z.infer<typeof dataFileSchema>;

/** Collections in the data file, i.e. everything except `version`. */
export type AppData = Omit<DataFile, "version">;

/** The names of the collections, e.g. "tasks". */
export type CollectionName = keyof AppData;

export function emptyData(): AppData {
  // Parsing a bare file fills every collection with its default (an empty list).
  const { version: _version, ...data } = dataFileSchema.parse({ version: CURRENT_VERSION });
  return data;
}
