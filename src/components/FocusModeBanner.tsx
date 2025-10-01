import { useFocusStore } from '@/stores/useFocusStore';

export function FocusModeBanner() {
  const { isFocusMode, remainingMinutes, stopFocusMode } = useFocusStore();

  if (!isFocusMode) {
    return null;
  }

  return (
    <div className="border-b border-amber-400 bg-amber-500/10 text-amber-200">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3 text-sm">
        <p>
          集中モード中 — 残り {remainingMinutes} 分、新しい割り込みは Inbox に退避しています。
        </p>
        <button
          type="button"
          onClick={stopFocusMode}
          className="rounded border border-amber-300 px-3 py-1 text-xs font-medium text-amber-100 hover:bg-amber-300 hover:text-slate-900"
        >
          終了する
        </button>
      </div>
    </div>
  );
}
