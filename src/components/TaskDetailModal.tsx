import type { MouseEvent as ReactMouseEvent } from 'react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { generateAgentPrompt } from '@/services/aiInference';
import type { Task } from '@/types/task';
import { Chip } from './ui/Chip';

interface TaskDetailModalProps {
  task: Task;
  onClose: () => void;
}

export function TaskDetailModal({ task, onClose }: TaskDetailModalProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleGeneratePrompt = async () => {
    setIsGenerating(true);
    setError(null);
    setCopied(false);

    try {
      const generated = await generateAgentPrompt(task);
      setPrompt(generated);
    } catch (cause) {
      console.error(cause);
      setError('プロンプト生成に失敗しました。Gemini API 設定を確認してください。');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!prompt) {
      return;
    }

    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (cause) {
      console.error(cause);
      setError('クリップボードへのコピーに失敗しました。');
    }
  };

  const handleBackdropClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const formatDateTime = (value?: string) => {
    if (!value) {
      return '未設定';
    }
    try {
      return new Date(value).toLocaleString();
    } catch {
      return value;
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/80 px-4 py-10 backdrop-blur"
      role="dialog"
      aria-modal="true"
      onClick={handleBackdropClick}
    >
      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full border border-slate-600 px-3 py-1 text-xs text-slate-300 hover:border-accent hover:text-accent"
        >
          閉じる
        </button>

        <div className="grid gap-6 p-6 md:grid-cols-[2fr,1fr]">
          <section className="space-y-4">
            <header className="space-y-2">
              <h2 className="text-xl font-semibold text-slate-100">{task.title}</h2>
              <p className="text-sm text-slate-400">
                {task.description ? task.description : '説明は未入力です。'}
              </p>
              <div className="flex flex-wrap gap-2">
                <Chip label={`リスト: ${task.list}`} />
                <Chip label={`優先度: ${task.priority}`} />
                {task.dueAt ? <Chip tone="warning" label={`期限: ${formatDateTime(task.dueAt)}`} /> : null}
                {task.requester ? <Chip label={`依頼: ${task.requester}`} /> : null}
                {task.tags.map((tag) => (
                  <Chip key={tag} label={`#${tag}`} />
                ))}
              </div>
            </header>

            {task.subtasks.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-200">サブタスク</h3>
                <ul className="space-y-1 text-sm text-slate-300">
                  {task.subtasks.map((subtask) => (
                    <li key={subtask.id} className="flex items-center gap-2">
                      <span className="inline-flex h-2 w-2 rounded-full bg-accent" aria-hidden />
                      <span>{subtask.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {task.aiMeta ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-200">AI抽出情報</h3>
                <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-xs text-slate-300">
                  {task.aiMeta.extractedFields.dueAt ? (
                    <>
                      <dt>期限</dt>
                      <dd>{formatDateTime(task.aiMeta.extractedFields.dueAt)}</dd>
                    </>
                  ) : null}
                  {task.aiMeta.extractedFields.requester ? (
                    <>
                      <dt>依頼者</dt>
                      <dd>{task.aiMeta.extractedFields.requester}</dd>
                    </>
                  ) : null}
                  {typeof task.aiMeta.extractedFields.effortMins === 'number' ? (
                    <>
                      <dt>所要時間</dt>
                      <dd>{task.aiMeta.extractedFields.effortMins} 分</dd>
                    </>
                  ) : null}
                  {typeof task.aiMeta.extractedFields.priority === 'number' ? (
                    <>
                      <dt>推定優先度</dt>
                      <dd>{task.aiMeta.extractedFields.priority}</dd>
                    </>
                  ) : null}
                  <dt>信頼度</dt>
                  <dd>{Math.round((task.aiMeta.confidence ?? 0.5) * 100)}%</dd>
                </dl>
              </div>
            ) : null}

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGeneratePrompt}
                  className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-slate-950 hover:bg-sky-300 disabled:opacity-60"
                  disabled={isGenerating}
                >
                  {isGenerating ? '生成中…' : 'プロンプト生成'}
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="rounded-md border border-slate-600 px-3 py-2 text-sm text-slate-200 hover:border-accent hover:text-accent disabled:opacity-60"
                  disabled={!prompt}
                >
                  {copied ? 'コピー済み' : 'コピー'}
                </button>
              </div>
              {prompt ? (
                <textarea
                  className="h-40 w-full resize-none rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                />
              ) : (
                <p className="text-xs text-slate-500">
                  「プロンプト生成」を押すとAIエージェント向けの依頼文がここに表示されます。
                </p>
              )}
              {error ? <p className="text-xs text-rose-400">{error}</p> : null}
            </div>
          </section>

          <aside className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="text-sm font-semibold text-slate-200">メタ情報</h3>
            <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-xs text-slate-300">
              <dt>作成日</dt>
              <dd>{formatDateTime(task.createdAt)}</dd>
              <dt>更新日</dt>
              <dd>{formatDateTime(task.updatedAt)}</dd>
              <dt>ソース</dt>
              <dd>{task.source}</dd>
            </dl>

            {task.attachments.length > 0 ? (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-200">添付</h4>
                <ul className="space-y-3 text-xs text-slate-300">
                  {task.attachments.map((attachment) => (
                    <li key={attachment.id} className="space-y-2">
                      <p>{attachment.kind === 'image' ? 'スクリーンショット' : 'リンク'}: {attachment.pathOrUrl}</p>
                      {attachment.kind === 'image' ? (
                        <img
                          src={attachment.pathOrUrl}
                          alt="添付されたスクリーンショット"
                          className="max-h-48 w-full rounded-md object-contain"
                        />
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-slate-500">添付はありません。</p>
            )}
          </aside>
        </div>
      </div>
    </div>,
    document.body
  );
}
