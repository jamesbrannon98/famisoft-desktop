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
import { Button } from "@/components/ui/button";
import { tasksRepo } from "@/data/repositories/tasksRepo";
import { boardStatuses, type BoardStatus, type Task } from "@/data/schema";
import { BoardColumn } from "./BoardColumn";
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

/** The column holding `id`: a task id, or a column's own id when over its empty space. */
function columnOf(id: string, ids: ColumnIds): BoardStatus | undefined {
  if (isStatus(id)) return id;
  return boardStatuses.find((status) => ids[status].includes(id));
}

/** Puts focus back on a task's title after a move re-creates its row. */
function refocus(taskId: string) {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-task-title="${CSS.escape(taskId)}"]`)?.focus();
  });
}

interface BoardProps {
  columns: BoardColumns;
  onOpen: (task: Task) => void;
  /** The project the board is filtered to, if any: new tasks join it. */
  projectId?: string;
}

/**
 * The task board: To Do, In Progress and Done side by side. Rows can be dragged within a
 * column or into another one; moving into or out of Done completes or un-completes the task.
 */
export function Board({ columns, onOpen, projectId }: BoardProps) {
  const savedIds = useMemo(() => idsOf(columns), [columns]);
  const byId = useMemo(
    () => new Map([...columns.toDo, ...columns.inProgress, ...columns.done].map((t) => [t.id, t])),
    [columns],
  );

  /** While dragging: the order being previewed, as the row moves between columns. */
  const [dragIds, setDragIdsState] = useState<ColumnIds | null>(null);
  // The same order in a ref, so the drop handler always sees the latest preview.
  const dragIdsRef = useRef<ColumnIds | null>(null);
  function setDragIds(next: ColumnIds | null) {
    dragIdsRef.current = next;
    setDragIdsState(next);
  }
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const ids = dragIds ?? savedIds;

  // A drag starts only after the pointer moves a little, so clicks and double-clicks still work.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
    setDragIds(savedIds);
  }

  /** Moves the dragged row into another column as soon as it's over it, for a live preview. */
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

    // Keep showing the new order until the saved data catches up, so nothing flickers.
    setDragIds({ ...current, [column]: ordered });
    void tasksRepo.moveTo(id, column, ordered).finally(() => setDragIds(null));
  }

  /** Alt+arrow keys: up/down within the column, left/right to the neighbouring column. */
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
      {/* On a narrow window the columns keep their width and the board scrolls sideways. */}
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
              columns.done.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  title="Hide these from the board. They aren't deleted."
                  onClick={() => void tasksRepo.hideCompleted()}
                >
                  Clear completed
                </Button>
              )
            }
            footer={
              columns.hidden.length > 0 && (
                <div className="border-t px-2 py-1">
                  <Button
                    type="button"
                    variant="link"
                    size="xs"
                    className="px-1 text-muted-foreground"
                    aria-expanded={showHidden}
                    onClick={() => setShowHidden((s) => !s)}
                  >
                    {showHidden
                      ? `Hide ${columns.hidden.length} hidden`
                      : `Show ${columns.hidden.length} hidden`}
                  </Button>
                  {showHidden && (
                    // Dimmed, and not draggable, to tell them apart from the Done tasks above.
                    <ul className="opacity-60">
                      {columns.hidden.map((task) => (
                        <TaskRow key={task.id} task={task} onOpen={onOpen} />
                      ))}
                    </ul>
                  )}
                </div>
              )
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
