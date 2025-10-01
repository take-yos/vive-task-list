export const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export const GEMINI_MODELS = {
  text: 'gemini-2.0-flash',
  vision: 'gemini-2.0-flash'
} as const;

export const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY ?? '';

export function assertGeminiApiKey() {
  if (!GEMINI_API_KEY) {
    throw new Error('Gemini API キーが設定されていません。`VITE_GEMINI_API_KEY` を環境変数に指定してください。');
  }
}
