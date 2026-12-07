import { CURRENT_VERSION } from "./schema";

type RawData = Record<string, unknown> & { version: number };

const upgrades: Record<number, (data: RawData) => RawData> = {
  1: (data) => {
    const tasks = Array.isArray(data.tasks) ? (data.tasks as Record<string, unknown>[]) : [];
    const byAge = [...tasks].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    return {
      ...data,
      version: 2,
      tasks: byAge.map(({ priority: _priority, ...task }, index) => ({
        ...task,
        sortOrder: index,
      })),
    };
  },

  2: (data) => {
    const settings = (data.settings ?? {}) as Record<string, unknown>;
    const { deleteCompletedTasks, ...rest } = settings;
    return {
      ...data,
      version: 3,
      settings:
        deleteCompletedTasks === undefined
          ? rest
          : { ...rest, hideCompletedTasks: deleteCompletedTasks },
    };
  },

  3: (data) => {
    const tasks = Array.isArray(data.tasks) ? (data.tasks as Record<string, unknown>[]) : [];
    const done = tasks
      .filter((t) => t.completedAt)
      .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)));
    const doneOrder = new Map(done.map((t, index) => [t.id, index]));
    return {
      ...data,
      version: 4,
      tasks: tasks.map((t) =>
        t.completedAt
          ? { ...t, boardStatus: "done", sortOrder: doneOrder.get(t.id) }
          : { ...t, boardStatus: "toDo" },
      ),
    };
  },

  4: (data) => {
    const tasks = Array.isArray(data.tasks) ? (data.tasks as Record<string, unknown>[]) : [];
    const settings = (data.settings ?? {}) as Record<string, unknown>;
    const {
      hideCompletedTasks: _hideCompletedTasks,
      hideCompletedTasksAt: _hideCompletedTasksAt,
      ...rest
    } = settings;
    return {
      ...data,
      version: 5,
      tasks: tasks.map(({ hiddenAt: _hiddenAt, ...task }) => task),
      settings: rest,
    };
  },

  5: (data) => ({ ...data, version: 6 }),
};

export class DataFileTooNewError extends Error {
  constructor(version: number) {
    super(
      `The data file is version ${version}, but this copy of Famisoft only understands ` +
        `up to version ${CURRENT_VERSION}. Update Famisoft to open it.`,
    );
  }
}

export function upgradeToCurrent(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null || typeof (raw as RawData).version !== "number") {
    return raw;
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
