import { useMemo } from "react";
import { newId } from "@/lib/ids";
import { nowIso } from "@/lib/dates";
import type { AppData, BaseRecord, CollectionName } from "../schema";
import { useDataStore } from "../store";

export type EditableFields<T extends BaseRecord> = Omit<T, keyof BaseRecord>;

export function createRepository<T extends BaseRecord>(collection: CollectionName) {
  const all = (): T[] => collectionOf(useDataStore.getState().data);

  function collectionOf(data: unknown): T[] {
    return (data as Record<string, T[]>)[collection];
  }

  function replaceAll(records: T[]): void {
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

    async remove(id: string): Promise<void> {
      const now = nowIso();
      const deleted = { ...findLive(id), deletedAt: now, updatedAt: now };
      replaceAll(all().map((r) => (r.id === id ? deleted : r)));
    },

    async updateMany(ids: string[], changes: Partial<EditableFields<T>>): Promise<void> {
      if (ids.length === 0) return;
      const now = nowIso();
      const toUpdate = new Set(ids);
      replaceAll(
        all().map((r) =>
          toUpdate.has(r.id) && !r.deletedAt ? { ...r, ...changes, updatedAt: now } : r,
        ),
      );
    },

    async removeMany(ids: string[]): Promise<void> {
      if (ids.length === 0) return;
      const now = nowIso();
      const toDelete = new Set(ids);
      replaceAll(
        all().map((r) =>
          toDelete.has(r.id) && !r.deletedAt ? { ...r, deletedAt: now, updatedAt: now } : r,
        ),
      );
    },

    useList(): T[] {
      const records = useDataStore((state) => collectionOf(state.data));
      return useMemo(() => records.filter((r) => !r.deletedAt), [records]);
    },

    useListWithDeleted(): T[] {
      return useDataStore((state) => collectionOf(state.data));
    },
  };
}
