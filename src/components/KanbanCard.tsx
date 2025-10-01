import { CSS } from '@dnd-kit/utilities';
import { useSortable } from '@dnd-kit/sortable';

import type { Task } from '@/types/task';
import { Chip } from './ui/Chip';

interface KanbanCardProps {
  task: Task;
  index: number;
}

export function KanbanCard({ task, index }: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'card', task, index }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  const baseClass = 'group rounded-lg border border-slate-800 bg-slate-950/80 p-4 text-sm shadow-sm transition';
  const dragClass = isDragging ? 'ring-2 ring-accent' : 'hover:border-slate-700';

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`${baseClass} ${dragClass}`}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-100">{task.title}</h3>
        <span className="text-xs text-slate-500">#{index + 1}</span>
      </div>
      {task.description ? (
        <p className="mt-2 text-xs text-slate-400 max-h-20 overflow-hidden">{task.description}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {task.dueAt ? <Chip tone="warning" label={`期限: ${new Date(task.dueAt).toLocaleString()}`} /> : null}
        {task.requester ? <Chip label={`依頼: ${task.requester}`} /> : null}
        {task.tags.map((tag) => (
          <Chip key={tag} label={`#${tag}`} />
        ))}
      </div>
    </article>
  );
}

