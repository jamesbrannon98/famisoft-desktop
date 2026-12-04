import { create } from "zustand";
import { emptyData, type AppData } from "./schema";

export type LoadStatus = "loading" | "ready" | "error";

interface DataState {
  /** "ready" once the data file has been read (or created on first launch). */
  status: LoadStatus;
  /** Why loading failed. While set, nothing is ever saved, so the file isn't overwritten. */
  loadError: string | null;
  /** Why the most recent save failed, cleared by the next successful save. */
  saveError: string | null;
  /** All app data, held in memory. Only the repositories change this. */
  data: AppData;
}

/**
 * The in-memory store. Internal to the data layer: the UI goes through
 * src/data/repositories/ and the hooks in src/data/persistence.ts.
 */
export const useDataStore = create<DataState>()(() => ({
  status: "loading",
  loadError: null,
  saveError: null,
  data: emptyData(),
}));
