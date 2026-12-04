import { CURRENT_VERSION } from "./schema";

/**
 * Upgrade functions for older data files. The function at key N turns a version-N file
 * into a version-(N+1) file. Example for a future version 2:
 *
 *   1: (data) => ({ ...data, version: 2, tasks: data.tasks.map(...) }),
 *
 * Never edit an upgrade once it has shipped; add a new one instead.
 */
type RawData = Record<string, unknown> & { version: number };

const upgrades: Record<number, (data: RawData) => RawData> = {};

export class DataFileTooNewError extends Error {
  constructor(version: number) {
    super(
      `The data file is version ${version}, but this copy of Famisoft only understands ` +
        `up to version ${CURRENT_VERSION}. Update Famisoft to open it.`,
    );
  }
}

/** Brings a parsed data file up to CURRENT_VERSION. */
export function upgradeToCurrent(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null || typeof (raw as RawData).version !== "number") {
    return raw; // Let schema validation report the problem.
  }

  let data = raw as RawData;
  if (data.version > CURRENT_VERSION) throw new DataFileTooNewError(data.version);

  while (data.version < CURRENT_VERSION) {
    const upgrade = upgrades[data.version];
    if (!upgrade) throw new Error(`No upgrade from data file version ${data.version}.`);
    data = upgrade(data);
  }
  return data;
}
