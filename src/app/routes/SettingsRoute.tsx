export function SettingsRoute() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6 px-6 py-10">
        <h1 className="text-2xl font-semibold">設定</h1>
        <section>
          <h2 className="text-lg font-medium">PWA</h2>
          <p className="mt-2 text-sm text-slate-300">
            オフラインキャッシュや自動更新は Service Worker によって管理されます。
          </p>
        </section>
        <section>
          <h2 className="text-lg font-medium">ショートカット</h2>
          <ul className="mt-2 space-y-2 text-sm text-slate-300">
            <li><kbd className="rounded bg-slate-800 px-2 py-1">Ctrl</kbd> + <kbd className="rounded bg-slate-800 px-2 py-1">Shift</kbd> + <kbd className="rounded bg-slate-800 px-2 py-1">T</kbd> : クイック入力</li>
            <li><kbd className="rounded bg-slate-800 px-2 py-1">Ctrl</kbd> + <kbd className="rounded bg-slate-800 px-2 py-1">K</kbd> : コマンドパレット</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
