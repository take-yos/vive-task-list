import { CSS } from '@dnd-kit/utilities';
import { useSortable } from '@dnd-kit/sortable';
import { useCallback } from 'react';
import type { KeyboardEvent } from 'react';

import type { Task } from '@/types/task';
import { Chip } from './ui/Chip';

interface KanbanCardProps {
  task: Task;
  index: number;
  onSelect: (task: Task) => void;
}

export function KanbanCard({ task, index, onSelect }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: task.id,
    data: { type: 'card', task, index }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  const className = [
    'group relative rounded-lg border border-slate-800 bg-slate-950/80 p-4 text-sm shadow-sm transition',
    isDragging ? 'ring-2 ring-accent' : 'hover:border-slate-700'
  ].join(' ');

  const handleClick = useCallback(() => {
    onSelect(task);
  }, [onSelect, task]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelect(task);
      }
    },
    [onSelect, task]
  );

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={className}
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-start justify-between gap-3 pr-10">
        <h3 className="text-sm font-semibold text-slate-100">{task.title}</h3>
        <span className="text-xs text-slate-500">#{index + 1}</span>
      </div>
      {task.description ? (
        <p className="mt-2 max-h-20 overflow-hidden text-xs text-slate-400">{task.description}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {task.dueAt ? <Chip tone="warning" label={`期限: ${new Date(task.dueAt).toLocaleString()}`} /> : null}
        {task.requester ? <Chip label={`依頼: ${task.requester}`} /> : null}
        {task.tags.map((tag) => (
          <Chip key={tag} label={`#${tag}`} />
        ))}
      </div>
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="absolute right-3 top-3 hidden rounded-md border border-slate-700 px-2 py-1 text-[11px] uppercase tracking-wide text-slate-400 transition hover:border-accent hover:text-accent group-hover:flex"
        {...attributes}
        {...listeners}
        onClick={(event) => event.stopPropagation()}
        aria-label="ドラッグして並び替え"
      >
        Drag
      </button>
    </article>
  );
}
