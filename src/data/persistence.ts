import { getCurrentWindow } from "@tauri-apps/api/window";
import * as z from "zod/mini";
import { CURRENT_VERSION, dataFileSchema, emptyData, type AppData } from "./schema";
import { jsonFileStorage } from "./storage/jsonFileStorage";
import type { StorageAdapter } from "./storage/storage";
import { useDataStore } from "./store";
import { upgradeToCurrent } from "./upgrades";

/** Wait this long after the last change before saving, so a burst of edits is one write. */
const SAVE_DELAY_MS = 500;

const storage: StorageAdapter = jsonFileStorage;
let saveTimer: ReturnType<typeof setTimeout> | undefined;
/** Saves run one after another, never at the same time. */
let saveChain: Promise<void> = Promise.resolve();
let started = false;

/** Loads the data file into the store and starts saving changes. Call once at startup. */
export async function initData(): Promise<void> {
  if (started) return;
  started = true;

  try {
    const text = await storage.load();
    const isFirstLaunch = text === null;
    const data = isFirstLaunch ? emptyData() : parseDataFile(text);

    useDataStore.setState({ status: "ready", data });

    // Create the file right away on first launch, so it's there to find and back up.
    if (isFirstLaunch) await saveNow();

    useDataStore.subscribe((state, previous) => {
      if (state.data !== previous.data) scheduleSave();
    });
    await saveBeforeClosing();
  } catch (error) {
    const location = await storage.describeLocation().catch(() => "the app data folder");
    useDataStore.setState({
      status: "error",
      loadError: `Famisoft couldn't open its data file at ${location}. ${describe(error)}`,
    });
  }
}

function parseDataFile(text: string): AppData {
  const file = dataFileSchema.parse(upgradeToCurrent(JSON.parse(text)));
  const { version: _version, ...data } = file;
  return data;
}

function serialize(): string {
  const { data } = useDataStore.getState();
  // Indented so the file is easy to read.
  return `${JSON.stringify({ version: CURRENT_VERSION, ...data }, null, 2)}\n`;
}

function scheduleSave(): void {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = undefined;
    void saveNow();
  }, SAVE_DELAY_MS);
}

function saveNow(): Promise<void> {
  saveChain = saveChain.then(async () => {
    try {
      // Serialize at write time, so the latest data is what gets saved.
      await storage.save(serialize());
      useDataStore.setState({ saveError: null });
    } catch (error) {
      console.error("Saving data failed", error);
      useDataStore.setState({
        saveError: `Your latest changes couldn't be saved. ${describe(error)}`,
      });
    }
  });
  return saveChain;
}

/** Saves any change that is still waiting for its delay to pass. */
export function flushPendingSave(): Promise<void> {
  if (saveTimer !== undefined) {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    void saveNow();
  }
  return saveChain;
}

/** Finishes a pending save before the window closes, so the last edit isn't lost. */
async function saveBeforeClosing(): Promise<void> {
  try {
    await getCurrentWindow().onCloseRequested(async () => {
      await flushPendingSave();
    });
  } catch {
    // Not running inside Tauri: no window to watch.
  }
}

function describe(error: unknown): string {
  if (error instanceof z.core.$ZodError)
    return `Its contents aren't valid:\n${z.prettifyError(error)}`;
  if (error instanceof SyntaxError) return "It isn't valid JSON.";
  if (error instanceof Error) return error.message;
  return String(error);
}

/** Load and save status, for the app shell. */
export function useDataStatus() {
  const status = useDataStore((s) => s.status);
  const loadError = useDataStore((s) => s.loadError);
  const saveError = useDataStore((s) => s.saveError);
  return { status, loadError, saveError };
}
