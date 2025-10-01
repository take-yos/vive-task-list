import { FocusModeBanner } from '@/components/FocusModeBanner';
import { KanbanBoard } from '@/components/KanbanBoard';
import { BoardToolbar } from '@/components/BoardToolbar';

export function BoardRoute() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950">
      <BoardToolbar />
      <main className="flex-1 overflow-hidden">
        <FocusModeBanner />
        <KanbanBoard />
      </main>
    </div>
  );
}
