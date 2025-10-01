import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useMemo, useState } from 'react';

import { KanbanColumn } from './KanbanColumn';
import { TaskDetailModal } from './TaskDetailModal';
import { useTaskStore } from '@/stores/useTaskStore';
import type { Task, TaskList } from '@/types/task';

export function KanbanBoard() {
  const columnOrder = useTaskStore((state) => state.columnOrder);
  const tasks = useTaskStore((state) => state.tasks);
  const moveTask = useTaskStore((state) => state.moveTask);
  const reorderTask = useTaskStore((state) => state.reorderTask);
  const getTaskById = useTaskStore((state) => state.getTaskById);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const tasksByColumn = useMemo(() => {
    return columnOrder.reduce<Record<TaskList, Task[]>>((acc, column) => {
      acc[column] = tasks
        .filter((task) => task.list === column)
        .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0));
      return acc;
    }, { TODAY: [], INBOX: [], LATER: [] });
  }, [columnOrder, tasks]);

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeTask = getTaskById(String(active.id));
    if (!activeTask) return;
    const overData = over.data.current as { type?: string; list?: TaskList; task?: Task } | undefined;
    if (!overData) return;

    if (overData.type === 'column' && activeTask.list !== overData.list) {
      moveTask(activeTask.id, overData.list!, 0);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) {
      return;
    }

    const activeTask = getTaskById(String(active.id));
    if (!activeTask) {
      return;
    }

    const overData = over.data.current as { type?: string; list?: TaskList; task?: Task } | undefined;
    if (!overData) {
      return;
    }

    if (overData.type === 'column') {
      moveTask(activeTask.id, overData.list!, 0);
      return;
    }

    if (overData.type === 'card' && overData.task) {
      const destinationList = overData.task.list;
      const columnTasks = tasksByColumn[destinationList];
      const overIndex = columnTasks.findIndex((task) => task.id === overData.task?.id);

      if (activeTask.list !== destinationList) {
        moveTask(activeTask.id, destinationList, overIndex);
      } else {
        const activeIndex = columnTasks.findIndex((task) => task.id === activeTask.id);
        if (activeIndex !== -1 && overIndex !== -1 && activeIndex !== overIndex) {
          reorderTask(activeTask.id, overIndex);
        }
      }
    }
  };

  const selectedTask = activeTaskId ? getTaskById(activeTaskId) : null;

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl gap-4 px-6 py-8">
        <DndContext sensors={sensors} onDragEnd={handleDragEnd} onDragOver={handleDragOver}>
          {columnOrder.map((column) => (
            <SortableContext
              key={column}
              items={tasksByColumn[column].map((task) => task.id)}
              strategy={verticalListSortingStrategy}
            >
              <KanbanColumn
                list={column}
                tasks={tasksByColumn[column]}
                onSelect={(task) => setActiveTaskId(task.id)}
              />
            </SortableContext>
          ))}
        </DndContext>
      </div>
      {selectedTask ? (
        <TaskDetailModal task={selectedTask} onClose={() => setActiveTaskId(null)} />
      ) : null}
    </div>
  );
}
