import { BellIcon } from '@heroicons/react/24/outline';
import { useTaskStore } from '@/stores/useTaskStore';

export function NotificationBell() {
  const dueSoonCount = useTaskStore((state) => state.tasks.filter((task) => task.list === 'TODAY').length);

  return (
    <button
      type="button"
      className="relative flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-slate-200 transition hover:text-accent"
      title="今日のタスク数"
    >
      <span className="sr-only">今日のタスク</span>
      <BellIcon className="h-5 w-5" aria-hidden />
      {dueSoonCount > 0 ? (
        <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-semibold text-slate-950">
          {dueSoonCount}
        </span>
      ) : null}
    </button>
  );
}
