import type { AiMeta } from './ai';

export type TaskList = 'TODAY' | 'INBOX' | 'LATER';
export type TaskStatus = 'TODO' | 'DOING' | 'DONE' | 'DEFERRED';

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  status: TaskStatus;
}

export interface Attachment {
  id: string;
  taskId: string;
  kind: 'image' | 'link';
  pathOrUrl: string;
  contentHash: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  list: TaskList;
  priority: number;
  dueAt?: string;
  effortMins?: number;
  requester?: string;
  tags: string[];
  source: 'text' | 'screenshot' | 'clipboard';
  aiMeta?: AiMeta;
  createdAt: string;
  updatedAt: string;
  orderIndex: number;
  subtasks: Subtask[];
  attachments: Attachment[];
}
