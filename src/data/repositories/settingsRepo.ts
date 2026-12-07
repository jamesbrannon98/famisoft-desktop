import type { Settings } from "../schema";
import { useDataStore } from "../store";

export const settingsRepo = {
  async get(): Promise<Settings> {
    return useDataStore.getState().data.settings;
  },

  async update(changes: Partial<Settings>): Promise<Settings> {
    const settings = { ...useDataStore.getState().data.settings, ...changes };
    useDataStore.setState((state) => ({ data: { ...state.data, settings } }));
    return settings;
  },

  useSettings(): Settings {
    return useDataStore((state) => state.data.settings);
  },
};
