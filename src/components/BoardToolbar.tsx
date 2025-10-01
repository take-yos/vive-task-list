import { useEffect, useState } from 'react';

import { NotificationBell } from './NotificationBell';
import { PwaInstallPrompt } from './PwaInstallPrompt';
import { QuickCaptureModal } from './QuickCaptureModal';

export function BoardToolbar() {
  const [isQuickCaptureOpen, setQuickCaptureOpen] = useState(false);

  useEffect(() => {
    const toggle = () => setQuickCaptureOpen((prev) => !prev);
    window.addEventListener('quick-capture:toggle', toggle);
    return () => window.removeEventListener('quick-capture:toggle', toggle);
  }, []);

  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-4">
          <span className="text-lg font-semibold text-slate-100">今日やることリスト</span>
          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
            ローカル優先 / PWA
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setQuickCaptureOpen(true)}
            className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-slate-950 transition hover:bg-sky-300"
          >
            クイック追加
          </button>
          <NotificationBell />
          <PwaInstallPrompt />
        </div>
      </div>
      <QuickCaptureModal open={isQuickCaptureOpen} onClose={() => setQuickCaptureOpen(false)} />
    </header>
  );
}
