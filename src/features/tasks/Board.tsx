import { useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import { boardStatuses, type BoardStatus, type Task } from "@/data/schema";
import { BoardColumn } from "./BoardColumn";
import { ClearCompletedButton } from "./ClearCompletedButton";
import type { BoardColumns } from "./orderTasks";
import { QuickAddRow } from "./QuickAddRow";
import type { MoveDirection } from "./SortableTaskRow";
import { TaskRow } from "./TaskRow";

const columnTitles: Record<BoardStatus, string> = {
  toDo: "To Do",
  inProgress: "In Progress",
  done: "Done",
};

/** Task ids per column, in order. */
type ColumnIds = Record<BoardStatus, string[]>;

function idsOf(columns: BoardColumns): ColumnIds {
  return {
    toDo: columns.toDo.map((t) => t.id),
    inProgress: columns.inProgress.map((t) => t.id),
    done: columns.done.map((t) => t.id),
  };
}

function isStatus(id: string): id is BoardStatus {
  return (boardStatuses as readonly string[]).includes(id);
}

function columnOf(id: string, ids: ColumnIds): BoardStatus | undefined {
  if (isStatus(id)) return id;
  return boardStatuses.find((status) => ids[status].includes(id));
}

function refocus(taskId: string) {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-task-title="${CSS.escape(taskId)}"]`)?.focus();
  });
}

interface BoardProps {
  columns: BoardColumns;
  onOpen: (task: Task) => void;
  projectId?: string;
}

export function Board({ columns, onOpen, projectId }: BoardProps) {
  const savedIds = useMemo(() => idsOf(columns), [columns]);
  const byId = useMemo(
    () => new Map([...columns.toDo, ...columns.inProgress, ...columns.done].map((t) => [t.id, t])),
    [columns],
  );

  const [dragIds, setDragIdsState] = useState<ColumnIds | null>(null);
  const dragIdsRef = useRef<ColumnIds | null>(null);
  function setDragIds(next: ColumnIds | null) {
    dragIdsRef.current = next;
    setDragIdsState(next);
  }
  const [activeId, setActiveId] = useState<string | null>(null);
  const ids = dragIds ?? savedIds;

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
    setDragIds(savedIds);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const id = String(active.id);
    const current = dragIdsRef.current ?? savedIds;
    const from = columnOf(id, current);
    const to = columnOf(String(over.id), current);
    if (!from || !to || from === to) return;

    const target = current[to];
    const overIndex = target.indexOf(String(over.id));
    let insertAt = target.length;
    if (overIndex !== -1) {
      const draggedTop = active.rect.current.translated?.top ?? 0;
      const belowOver = draggedTop > over.rect.top + over.rect.height / 2;
      insertAt = overIndex + (belowOver ? 1 : 0);
    }
    setDragIds({
      ...current,
      [from]: current[from].filter((x) => x !== id),
      [to]: [...target.slice(0, insertAt), id, ...target.slice(insertAt)],
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    const id = String(active.id);
    const current = dragIdsRef.current ?? savedIds;
    const column = columnOf(id, current);
    if (!over || !column) {
      setDragIds(null);
      return;
    }

    let ordered = current[column];
    const overId = String(over.id);
    if (overId !== id && ordered.includes(overId)) {
      ordered = arrayMove(ordered, ordered.indexOf(id), ordered.indexOf(overId));
    }

    const unchanged =
      column === byId.get(id)?.boardStatus && ordered.join() === savedIds[column].join();
    if (unchanged) {
      setDragIds(null);
      return;
    }

    setDragIds({ ...current, [column]: ordered });
    void tasksRepo.moveTo(id, column, ordered).finally(() => setDragIds(null));
  }

  function moveByKeyboard(task: Task, direction: MoveDirection) {
    const column = task.boardStatus;
    if (direction === "up" || direction === "down") {
      const list = savedIds[column];
      const from = list.indexOf(task.id);
      const to = from + (direction === "up" ? -1 : 1);
      if (from === -1 || to < 0 || to >= list.length) return;
      void tasksRepo
        .moveTo(task.id, column, arrayMove(list, from, to))
        .then(() => refocus(task.id));
      return;
    }
    const next = boardStatuses[boardStatuses.indexOf(column) + (direction === "left" ? -1 : 1)];
    if (next) void tasksRepo.moveToEdge(task.id, next).then(() => refocus(task.id));
  }

  const activeTask = activeId ? byId.get(activeId) : undefined;
  const columnTasks = (status: BoardStatus) =>
    ids[status].map((id) => byId.get(id)).filter((t): t is Task => t !== undefined);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => {
        setActiveId(null);
        setDragIds(null);
      }}
    >
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[54rem] grid-cols-3 items-start gap-4">
          <BoardColumn
            status="toDo"
            title={columnTitles.toDo}
            tasks={columnTasks("toDo")}
            onOpen={onOpen}
            onMove={moveByKeyboard}
            lastRow={<QuickAddRow status="toDo" projectId={projectId} />}
          />
          <BoardColumn
            status="inProgress"
            title={columnTitles.inProgress}
            tasks={columnTasks("inProgress")}
            onOpen={onOpen}
            onMove={moveByKeyboard}
            lastRow={<QuickAddRow status="inProgress" projectId={projectId} />}
          />
          <BoardColumn
            status="done"
            title={columnTitles.done}
            tasks={columnTasks("done")}
            onOpen={onOpen}
            onMove={moveByKeyboard}
            headerAction={
              <ClearCompletedButton
                count={columns.done.length}
                onConfirm={() => void tasksRepo.removeMany(columns.done.map((t) => t.id))}
              />
            }
          />
        </div>
      </div>

      <DragOverlay>
        {activeTask && (
          <ul>
            <TaskRow task={activeTask} onOpen={() => {}} dragging="overlay" />
          </ul>
        )}
      </DragOverlay>
    </DndContext>
  );
}
