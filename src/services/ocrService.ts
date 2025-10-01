import type { AiExtractedFields } from '@/types/ai';
import { GEMINI_API_KEY, GEMINI_BASE_URL, GEMINI_MODELS, assertGeminiApiKey } from '@/env/gemini';

interface OcrResult {
  text: string;
  blocks: Array<{ type: string; text: string }>;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'X-Goog-Api-Key': GEMINI_API_KEY
} as const;

export async function runScreenshotOcr(imageBlob: Blob): Promise<OcrResult> {
  assertGeminiApiKey();

  const reader = new FileReader();
  const base64 = await new Promise<string>((resolve, reject) => {
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        resolve(result.split(',')[1] ?? '');
      } else {
        reject(new Error('画像のBase64変換に失敗しました'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(imageBlob);
  });

  const response = await fetch(
    `${GEMINI_BASE_URL}/${GEMINI_MODELS.vision}:generateContent`,
    {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: '以下の画像からテキストを抽出し、会話やリスト構造を維持してください。JSONで応答してください。'
              },
              {
                inlineData: {
                  mimeType: imageBlob.type,
                  data: base64
                }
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
    throw new Error(`Gemini OCR 呼び出しに失敗しました: ${response.status}`);
  }

  const payload = await response.json();
  const candidate = payload.candidates?.[0];
  const text = candidate?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Geminiから期待するOCRレスポンスが得られませんでした');
  }

  const parsed = JSON.parse(text);
  return {
    text: parsed.text ?? '',
    blocks: parsed.blocks ?? []
  } satisfies OcrResult;
}

export async function extractFieldsFromOcr(text: string): Promise<AiExtractedFields> {
  assertGeminiApiKey();

  const response = await fetch(
    `${GEMINI_BASE_URL}/${GEMINI_MODELS.text}:generateContent`,
    {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: buildOcrFieldPrompt(text)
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
    throw new Error(`Gemini 抽出呼び出しに失敗しました: ${response.status}`);
  }

  const payload = await response.json();
  const candidate = payload.candidates?.[0];
  const resultText = candidate?.content?.parts?.[0]?.text;
  if (!resultText) {
    throw new Error('Geminiから期待する抽出レスポンスが得られませんでした');
  }

  const parsed = JSON.parse(resultText);
  return parsed.extractedFields ?? {};
}

function buildOcrFieldPrompt(text: string) {
  return `以下はスクリーンショットから抽出されたテキストです。タスク化に必要な値を JSON で返してください。

テキスト:
${text}

出力スキーマ:
{
  "extractedFields": {
    "dueAt"?: ISO8601,
    "requester"?: string,
    "effortMins"?: number,
    "priority"?: 1-5
  }
}`;
}
