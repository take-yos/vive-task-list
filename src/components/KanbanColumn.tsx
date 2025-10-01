import { useDroppable } from '@dnd-kit/core';

import { KanbanCard } from './KanbanCard';
import type { Task, TaskList } from '@/types/task';

interface KanbanColumnProps {
  list: TaskList;
  tasks: Task[];
  onSelect: (task: Task) => void;
}

const columnTitles: Record<TaskList, string> = {
  TODAY: 'Today',
  INBOX: 'Inbox',
  LATER: 'Later'
};

export function KanbanColumn({ list, tasks, onSelect }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `column-${list}`, data: { type: 'column', list } });

  return (
    <section
      ref={setNodeRef}
      className={`flex min-h-full w-full max-w-sm flex-col rounded-xl border border-slate-800 bg-slate-900/60 backdrop-blur ${
        isOver ? 'ring-2 ring-accent/60' : ''
      }`}
    >
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">{columnTitles[list]}</h2>
        <span className="text-xs text-slate-500">{tasks.length} 件</span>
      </header>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {tasks.map((task, index) => (
          <KanbanCard key={task.id} task={task} index={index} onSelect={onSelect} />
        ))}
        {tasks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-700 px-3 py-6 text-center text-xs text-slate-500">
            ここにタスクをドラッグしてください
          </p>
        ) : null}
      </div>
    </section>
  );
}
