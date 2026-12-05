import { useMemo } from "react";
import { newId } from "@/lib/ids";
import { nowIso } from "@/lib/dates";
import type { AppData, BaseRecord, CollectionName } from "../schema";
import { useDataStore } from "../store";

/** The fields a caller may set. id and timestamps are managed by the repository. */
export type EditableFields<T extends BaseRecord> = Omit<T, keyof BaseRecord>;

/**
 * Builds the standard repository for one collection, e.g.
 * `export const tasksRepo = createRepository<Task>("tasks")`.
 *
 * Reads and writes are async, so the storage behind them can change without touching the UI.
 * `useList()` is the exception: a React hook that re-renders when the collection changes.
 * Deleted records are kept (with `deletedAt` set) but never returned.
 */
export function createRepository<T extends BaseRecord>(collection: CollectionName) {
  const all = (): T[] => collectionOf(useDataStore.getState().data);

  function collectionOf(data: unknown): T[] {
    return (data as Record<string, T[]>)[collection];
  }

  function replaceAll(records: T[]): void {
    // T is the record type of `collection`; TypeScript can't link the two, hence the cast.
    useDataStore.setState((state) => ({
      data: { ...state.data, [collection]: records as unknown as AppData[CollectionName] },
    }));
  }

  function findLive(id: string): T {
    const record = all().find((r) => r.id === id && !r.deletedAt);
    if (!record) throw new Error(`No ${collection} record with id ${id}.`);
    return record;
  }

  return {
    async list(): Promise<T[]> {
      return all().filter((r) => !r.deletedAt);
    },

    async get(id: string): Promise<T | undefined> {
      return all().find((r) => r.id === id && !r.deletedAt);
    },

    async create(fields: EditableFields<T>): Promise<T> {
      const now = nowIso();
      const record = { ...fields, id: newId(), createdAt: now, updatedAt: now } as T;
      replaceAll([...all(), record]);
      return record;
    },

    async update(id: string, changes: Partial<EditableFields<T>>): Promise<T> {
      const updated = { ...findLive(id), ...changes, updatedAt: nowIso() };
      replaceAll(all().map((r) => (r.id === id ? updated : r)));
      return updated;
    },

    /** Soft delete: the record stays in the file with `deletedAt` set. */
    async remove(id: string): Promise<void> {
      const now = nowIso();
      const deleted = { ...findLive(id), deletedAt: now, updatedAt: now };
      replaceAll(all().map((r) => (r.id === id ? deleted : r)));
    },

    /** Live list of records for React components. */
    useList(): T[] {
      const records = useDataStore((state) => collectionOf(state.data));
      return useMemo(() => records.filter((r) => !r.deletedAt), [records]);
    },
  };
}
