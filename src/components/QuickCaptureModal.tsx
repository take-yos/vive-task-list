import type { ChangeEvent, ClipboardEvent, FormEvent } from 'react';
import type { AiMeta } from '@/types/ai';
import type { GeminiExtractResult } from '@/services/aiInference';
import type { Task, TaskList } from '@/types/task';
import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';

import { extractTaskMetadata } from '@/services/aiInference';
import { runScreenshotOcr } from '@/services/ocrService';
import { useTaskStore } from '@/stores/useTaskStore';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
}

const listOptions: Array<{ value: TaskList; label: string }> = [
  { value: 'TODAY', label: 'Today' },
  { value: 'INBOX', label: 'Inbox' },
  { value: 'LATER', label: 'Later' }
];

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert blob to data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });

type TaskSource = Task['source'];

type PrefetchedTask = {
  text: string;
  result: GeminiExtractResult;
};

type PastedImage = {
  dataUrl: string;
  mimeType: string;
};

export function QuickCaptureModal({ open, onClose }: QuickCaptureModalProps) {
  const addTask = useTaskStore((state) => state.addTask);
  const [title, setTitle] = useState('');
  const [list, setList] = useState<TaskList>('INBOX');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [pastedImage, setPastedImage] = useState<PastedImage | null>(null);
  const [prefetchedTask, setPrefetchedTask] = useState<PrefetchedTask | null>(null);
  const [inputSource, setInputSource] = useState<TaskSource>('text');

  useEffect(() => {
    if (!open) {
      setTitle('');
      setList('INBOX');
      setError(null);
      setIsLoading(false);
      setIsProcessingImage(false);
      setPastedImage(null);
      setPrefetchedTask(null);
      setInputSource('text');
      return;
    }

    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleTitleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setTitle(event.target.value);
  };

  const handlePaste = async (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(event.clipboardData?.items ?? []);
    const imageItem = items.find((item) => item.type.startsWith('image/'));

    if (!imageItem) {
      return;
    }

    const file = imageItem.getAsFile();
    if (!file) {
      return;
    }

    event.preventDefault();
    setError(null);
    setIsProcessingImage(true);

    try {
      const dataUrl = await blobToDataUrl(file);
      setPastedImage({ dataUrl, mimeType: file.type });
      setInputSource('screenshot');

      const ocrResult = await runScreenshotOcr(file);
      const structured = await extractTaskMetadata({ text: ocrResult.text });
      const normalizedTitle = structured.title?.trim().length
        ? structured.title.trim()
        : ocrResult.text.trim() || title;

      setTitle(normalizedTitle);
      setPrefetchedTask({ text: normalizedTitle, result: structured });

      if (structured.extractedFields.dueAt) {
        setList('TODAY');
      }
    } catch (cause) {
      console.error(cause);
      setError('スクリーンショットの解析に失敗しました。もう一度お試しください。');
      setPastedImage(null);
      setPrefetchedTask(null);
      setInputSource('text');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleRemoveImage = () => {
    setPastedImage(null);
    setPrefetchedTask(null);
    setInputSource('text');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }

    if (isProcessingImage) {
      setError('スクリーンショットの解析が完了するまでお待ちください。');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const trimmedTitle = title.trim();
      let result: GeminiExtractResult;

      if (prefetchedTask && prefetchedTask.text === trimmedTitle) {
        result = prefetchedTask.result;
      } else {
        result = await extractTaskMetadata({ text: trimmedTitle });
      }

      console.log('[QuickCapture] Gemini result', result);

      const aiMeta: AiMeta = {
        confidence: result.confidence,
        extractedFields: result.extractedFields,
        suggestions: result.suggestions,
        spans: result.spans
      };

      addTask({
        title: result.title.trim(),
        description: result.description ?? '',
        list,
        tags: [],
        dueAt: result.extractedFields.dueAt,
        requester: result.extractedFields.requester,
        aiMeta,
        source: inputSource,
        attachments: pastedImage
          ? [
              {
                kind: 'image',
                pathOrUrl: pastedImage.dataUrl
              }
            ]
          : undefined
      });

      onClose();
    } catch (cause) {
      console.error(cause);
      setError('タスク抽出に失敗しました。Gemini API 設定を確認してください。');
    } finally {
      setIsLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[999] bg-slate-950/70 backdrop-blur-sm" role="dialog" aria-modal="true">
      <div className="flex min-h-full items-center justify-center overflow-y-auto px-4 py-10">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-xl"
        >
          <h2 className="text-lg font-semibold text-slate-100">クイック追加</h2>
          <p className="mt-1 text-sm text-slate-400">
            Gemini API を使って期限や依頼者などを自動抽出します。スクリーンショットを貼り付けるとOCRします。
          </p>
          <label className="mt-4 block text-sm font-medium text-slate-300" htmlFor="quick-title">
            タスク内容
          </label>
          <textarea
            id="quick-title"
            value={title}
            onChange={handleTitleChange}
            onPaste={handlePaste}
            className="mt-2 h-24 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-accent focus:outline-none"
            placeholder="例: 明日9:30までに #請求書 を @山田 へ送付"
            autoFocus
            disabled={isLoading || isProcessingImage}
          />
          <label className="mt-4 block text-sm font-medium text-slate-300" htmlFor="quick-list">
            追加先リスト
          </label>
          <select
            id="quick-list"
            value={list}
            onChange={(event) => setList(event.target.value as TaskList)}
            className="mt-2 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-accent focus:outline-none"
            disabled={isLoading || isProcessingImage}
          >
            {listOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {pastedImage ? (
            <div className="mt-4 rounded-lg border border-slate-700 bg-slate-900/60 p-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>貼り付けたスクリーンショット</span>
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-200 hover:bg-slate-700"
                  disabled={isProcessingImage}
                >
                  削除
                </button>
              </div>
              <img
                src={pastedImage.dataUrl}
                alt="貼り付けたスクリーンショット"
                className="mt-3 max-h-48 w-full rounded-md object-contain"
              />
            </div>
          ) : null}

          {isProcessingImage ? (
            <p className="mt-3 text-xs text-slate-400">スクリーンショットを解析中です…</p>
          ) : null}

          {error ? <p className="mt-3 text-xs text-rose-400">{error}</p> : null}

          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
              disabled={isLoading || isProcessingImage}
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-slate-950 hover:bg-sky-300 disabled:opacity-60"
              disabled={isLoading || isProcessingImage}
            >
              {isLoading ? '解析中…' : '追加する'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
