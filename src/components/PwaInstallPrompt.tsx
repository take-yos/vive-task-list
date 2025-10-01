import { useEffect, useState } from 'react';

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<Event | null>(null);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleClick = async () => {
    const promptEvent = deferredPrompt as any;
    if (!promptEvent) {
      return;
    }

    setIsInstalling(true);
    promptEvent.prompt();
    await promptEvent.userChoice;
    setIsInstalling(false);
    setDeferredPrompt(null);
  };

  if (!deferredPrompt) {
    return (
      <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">
        インストール済み
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={isInstalling}
      onClick={handleClick}
      className="rounded-md border border-accent px-3 py-2 text-sm font-medium text-accent transition hover:bg-accent hover:text-slate-950 disabled:opacity-60"
    >
      {isInstalling ? 'インストール中…' : 'PWA インストール' }
    </button>
  );
}
