import { appDataDir, join } from "@tauri-apps/api/path";
import {
  BaseDirectory,
  exists,
  mkdir,
  readTextFile,
  rename,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import type { StorageAdapter } from "./storage";

const FILE_NAME = "famisoft-data.json";
const TEMP_NAME = `${FILE_NAME}.tmp`;
const inAppData = { baseDir: BaseDirectory.AppData };

/**
 * Stores the data as famisoft-data.json in the OS app-data folder, e.g.
 * %APPDATA%\com.famisoft.desktop on Windows.
 */
export const jsonFileStorage: StorageAdapter = {
  async load() {
    if (!(await exists(FILE_NAME, inAppData))) return null;
    return readTextFile(FILE_NAME, inAppData);
  },

  async save(text) {
    // The folder doesn't exist until the first save.
    await mkdir(await appDataDir(), { recursive: true });

    // Write a temporary file, then rename it over the real one. A rename either
    // happens completely or not at all, so a crash mid-save can't corrupt the data file.
    await writeTextFile(TEMP_NAME, text, inAppData);
    await rename(TEMP_NAME, FILE_NAME, {
      oldPathBaseDir: BaseDirectory.AppData,
      newPathBaseDir: BaseDirectory.AppData,
    });
  },

  async describeLocation() {
    return join(await appDataDir(), FILE_NAME);
  },
};
