import type { Task } from '@/types/task';
import type { AiMeta, AiMetaFieldSpan } from '@/types/ai';
import { GEMINI_API_KEY, GEMINI_BASE_URL, GEMINI_MODELS, assertGeminiApiKey } from '@/env/gemini';

export interface GeminiExtractResult {
  title: string;
  description: string;
  extractedFields: AiMeta['extractedFields'];
  suggestions: string[];
  confidence: number;
  spans?: AiMetaFieldSpan[];
}

const JSON_HEADERS = () => ({
  'Content-Type': 'application/json',
  'X-Goog-Api-Key': GEMINI_API_KEY
});

function coerceObject(value: unknown): Record<string, unknown> {
  if (!value) {
    return {};
  }

  if (typeof value === 'string') {
    try {
      return coerceObject(JSON.parse(value));
    } catch (error) {
      console.log('[Gemini] failed to parse string payload', error);
      return {};
    }
  }

  if (Array.isArray(value)) {
    const firstObject = value.find((item) => item && typeof item === 'object' && !Array.isArray(item));
    return coerceObject(firstObject);
  }

  if (typeof value === 'object') {
    return value as Record<string, unknown>;
  }

  return {};
}

function coerceExtractedFields(value: unknown): AiMeta['extractedFields'] {
  if (!value) {
    return {};
  }

  if (typeof value === 'string') {
    try {
      return coerceExtractedFields(JSON.parse(value));
    } catch (error) {
      console.log('[Gemini] failed to parse extractedFields', error);
      return {};
    }
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const result: AiMeta['extractedFields'] = {};
    if (typeof record.dueAt === 'string') {
      result.dueAt = record.dueAt;
    }
    if (typeof record.requester === 'string') {
      result.requester = record.requester;
    }
    if (typeof record.effortMins === 'number') {
      result.effortMins = record.effortMins;
    }
    if (typeof record.priority === 'number') {
      result.priority = record.priority;
    }
    return result;
  }

  return {};
}

function coerceSuggestions(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }
  return [];
}

function coerceSpans(value: unknown): AiMetaFieldSpan[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  return value
    .map((item) => {
      if (!item || typeof item !== 'object') {
        return undefined;
      }
      const record = item as Record<string, unknown>;
      if (typeof record.field !== 'string') {
        return undefined;
      }
      if (typeof record.start !== 'number' || typeof record.end !== 'number') {
        return undefined;
      }
      return {
        field: record.field as keyof AiMeta['extractedFields'],
        start: record.start,
        end: record.end
      } satisfies AiMetaFieldSpan;
    })
    .filter((item): item is AiMetaFieldSpan => Boolean(item));
}

export async function extractTaskMetadata(input: { text: string }): Promise<GeminiExtractResult> {
  assertGeminiApiKey();

  const response = await fetch(
    `${GEMINI_BASE_URL}/${GEMINI_MODELS.text}:generateContent`,
    {
      method: 'POST',
      headers: JSON_HEADERS(),
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: buildPrompt(input.text)
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API 呼び出しに失敗しました: ${response.status}`);
  }

  const payload = await response.json();
  const candidate = payload.candidates?.[0];
  const text = candidate?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Geminiから期待するレスポンスが得られませんでした');
  }

  console.log('[Gemini] raw response text', text);

  const parsedJson = JSON.parse(text) as unknown;
  console.log('[Gemini] parsed JSON', parsedJson);

  const payloadObject = coerceObject(parsedJson);

  const title = typeof payloadObject.title === 'string' && payloadObject.title.trim().length > 0 ? payloadObject.title.trim() : input.text;
  const description = typeof payloadObject.description === 'string' ? payloadObject.description.trim() : '';
  const extractedFields = coerceExtractedFields(payloadObject.extractedFields);
  const suggestions = coerceSuggestions(payloadObject.suggestions);
  const spans = coerceSpans(payloadObject.spans);
  const confidence = typeof payloadObject.confidence === 'number' ? payloadObject.confidence : 0.5;

  return {
    title,
    description,
    extractedFields,
    suggestions,
    confidence,
    spans
  } satisfies GeminiExtractResult;
}

export async function generateAgentPrompt(task: Task): Promise<string> {
  assertGeminiApiKey();

  const context = {
    title: task.title,
    description: task.description,
    status: task.status,
    list: task.list,
    dueAt: task.dueAt,
    requester: task.requester,
    effortMins: task.effortMins,
    priority: task.priority,
    tags: task.tags,
    subtasks: task.subtasks,
    aiMeta: task.aiMeta,
    attachments: task.attachments?.map((attachment) => ({
      kind: attachment.kind,
      pathOrUrl: attachment.pathOrUrl
    })),
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
  };

  const response = await fetch(
    `${GEMINI_BASE_URL}/${GEMINI_MODELS.text}:generateContent`,
    {
      method: 'POST',
      headers: JSON_HEADERS(),
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: buildPromptForAgent(context)
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 400
        }
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API 呼び出しに失敗しました: ${response.status}`);
  }

  const payload = await response.json();
  const candidate = payload.candidates?.[0];
  const text = candidate?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Geminiから期待するレスポンスが得られませんでした');
  }

  return text.trim();
}

export async function summarizeTasksDigest(input: { tasks: Array<{ title: string; list: string; dueAt?: string }>; focusMinutes: number }): Promise<string> {
  assertGeminiApiKey();

  const response = await fetch(
    `${GEMINI_BASE_URL}/${GEMINI_MODELS.text}:generateContent`,
    {
      method: 'POST',
      headers: JSON_HEADERS(),
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: buildSummaryPrompt(input)
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 300
        }
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API 呼び出しに失敗しました: ${response.status}`);
  }

  const payload = await response.json();
  const candidate = payload.candidates?.[0];
  const resultText = candidate?.content?.parts?.[0]?.text;
  if (!resultText) {
    throw new Error('Geminiから期待するレスポンスが得られませんでした');
  }

  return resultText.trim();
}

function buildPrompt(text: string) {
  return `以下のメモを今日やることリスト用のタスクに変換してください。
必須: JSON で返す。

入力:
${text}

出力スキーマ:
[
  {
    "title": string,
    "description": string,
    "extractedFields": {
      "dueAt"?: ISO8601,
      "requester"?: string,
      "effortMins"?: number,
      "priority"?: 1-5
    },
    "suggestions": string[],
    "spans"?: Array<{ "field": string, "start": number, "end": number }>
  }
]
日本語で自然な文面を維持しつつ、抽出値が不明な場合は null ではなく省略してください。`;
}

function buildPromptForAgent(context: {
  title: string;
  description: string;
  status: string;
  list: string;
  dueAt?: string;
  requester?: string;
  effortMins?: number;
  priority: number;
  tags: string[];
  subtasks: unknown;
  aiMeta?: AiMeta;
  attachments?: Array<{ kind: string; pathOrUrl: string }>;
  createdAt: string;
  updatedAt: string;
}) {
  const lines: string[] = [];
  lines.push('あなたは生産性アシスタントです。以下のタスクを実行するAIエージェントに依頼するためのプロンプトを日本語で作成してください。');
  lines.push('出力要件:');
  lines.push('- 一文目で依頼のゴールを明示する');
  lines.push('- 背景・目的・期待される成果物・制約条件（期限/所要時間/優先度等）を自然な文章で含める');
  lines.push('- 実行手順が必要な場合は簡潔に示す');
  lines.push('- 不明点がある場合の確認方法を最後に添える');
  lines.push('---');
  lines.push('タスク情報:');
  lines.push(JSON.stringify(context, null, 2));
  return lines.join('\n');
}

function buildSummaryPrompt({ tasks, focusMinutes }: { tasks: Array<{ title: string; list: string; dueAt?: string }>; focusMinutes: number }) {
  const rows = tasks
    .map((task) => `- [${task.list}] ${task.title}${task.dueAt ? ` (期限: ${task.dueAt})` : ''}`)
    .join('\n');

  return `以下は集中モード中に蓄積されたタスクです。残り ${focusMinutes} 分で再開するときのダイジェストを短く作ってください。
${rows}`;
}
