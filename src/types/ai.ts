export interface AiMetaFieldSpan {
  field: keyof AiExtractedFields;
  start: number;
  end: number;
}

export interface AiExtractedFields {
  dueAt?: string;
  requester?: string;
  effortMins?: number;
  priority?: number;
}

export interface AiMeta {
  confidence: number;
  extractedFields: AiExtractedFields;
  suggestions: string[];
  spans?: AiMetaFieldSpan[];
}
