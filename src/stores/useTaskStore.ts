import { create } from 'zustand';
import { arrayMove } from '@dnd-kit/sortable';

import type { Attachment, Task, TaskList } from '@/types/task';
import type { AiMeta } from '@/types/ai';

type TaskSource = Task['source'];
type AttachmentDraft = { kind: Attachment['kind']; pathOrUrl: string; contentHash?: string; };

interface CreateTaskInput {
  title: string;
  description?: string;
  list?: TaskList;
  tags?: string[];
  dueAt?: string;
  requester?: string;
  aiMeta?: AiMeta;
  source: TaskSource;
  attachments?: AttachmentDraft[];
}

interface TaskState {
  tasks: Task[];
  columnOrder: TaskList[];
  addTask: (input: CreateTaskInput) => void;
  moveTask: (taskId: string, list: TaskList, index?: number) => void;
  reorderTask: (taskId: string, targetIndex: number) => void;
  getTaskById: (taskId: string) => Task | undefined;
}

const now = () => new Date().toISOString();
const createId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2, 10));

const normalizeList = (items: Task[], list: TaskList) =>
  items.map((item, index) => ({
    ...item,
    list,
    orderIndex: index
  }));

const demoTasks: Task[] = [
  {
    id: createId(),
    title: 'Reply to design feedback',
    description: 'Compile feedback for the design channel before 16:00.',
    status: 'TODO',
    list: 'TODAY',
    priority: 3,
    dueAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
    requester: 'Yamada',
    effortMins: 30,
    tags: ['slack', 'design'],
    source: 'screenshot',
    aiMeta: undefined,
    createdAt: now(),
    updatedAt: now(),
    orderIndex: 0,
    subtasks: [],
    attachments: []
  },
  {
    id: createId(),
    title: 'Share invoice PDF with accounting',
    description: '',
    status: 'TODO',
    list: 'INBOX',
    priority: 2,
    dueAt: undefined,
    requester: 'Accounting Team',
    effortMins: undefined,
    tags: ['accounting'],
    source: 'text',
    aiMeta: undefined,
    createdAt: now(),
    updatedAt: now(),
    orderIndex: 0,
    subtasks: [],
    attachments: []
  },
  {
    id: createId(),
    title: 'Review monthly report draft',
    description: 'Review the draft and add comments before tomorrow morning.',
    status: 'TODO',
    list: 'LATER',
    priority: 2,
    dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    requester: 'Sato',
    effortMins: 45,
    tags: ['report'],
    source: 'clipboard',
    aiMeta: undefined,
    createdAt: now(),
    updatedAt: now(),
    orderIndex: 0,
    subtasks: [],
    attachments: []
  }
];

const createTask = (input: CreateTaskInput): Task => {
  const timestamp = now();
  const taskId = createId();

  const attachments = (input.attachments ?? []).map<Attachment>((attachment) => ({
    id: createId(),
    taskId,
    kind: attachment.kind,
    pathOrUrl: attachment.pathOrUrl,
    contentHash: attachment.contentHash ?? ''
  }));

  return {
    id: taskId,
    title: input.title,
    description: input.description ?? '',
    status: 'TODO',
    list: input.list ?? 'INBOX',
    priority: 3,
    dueAt: input.dueAt,
    effortMins: undefined,
    requester: input.requester,
    tags: input.tags ?? [],
    source: input.source,
    aiMeta: input.aiMeta,
    createdAt: timestamp,
    updatedAt: timestamp,
    orderIndex: 0,
    subtasks: [],
    attachments
  };
};

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: demoTasks,
  columnOrder: ['INBOX', 'TODAY', 'LATER'],
  addTask: (input) => {
    console.log('[TaskStore] addTask input', input);
    set((state) => {
      const newTask = createTask(input);
      console.log('[TaskStore] new task', newTask);

      const nextTasks = [...state.tasks, newTask];
      const listTasks = nextTasks.filter((candidate) => candidate.list === newTask.list);
      const normalizedList = normalizeList(listTasks, newTask.list);
      const updates = new Map<string, Task>(normalizedList.map((task) => [task.id, task]));

      return {
        ...state,
        tasks: nextTasks.map((candidate) => updates.get(candidate.id) ?? candidate)
      };
    });
  },
  moveTask: (taskId, list, index = 0) =>
    set((state) => {
      const task = state.tasks.find((candidate) => candidate.id === taskId);
      if (!task) return state;

      const others = state.tasks.filter((candidate) => candidate.id !== taskId);
      const lists: Record<TaskList, Task[]> = {
        TODAY: others.filter((candidate) => candidate.list === 'TODAY'),
        INBOX: others.filter((candidate) => candidate.list === 'INBOX'),
        LATER: others.filter((candidate) => candidate.list === 'LATER')
      };

      const safeIndex = Math.max(0, Math.min(index, lists[list].length));
      lists[list] = [
        ...lists[list].slice(0, safeIndex),
        { ...task, list, updatedAt: now() },
        ...lists[list].slice(safeIndex)
      ];

      const updates = new Map<string, Task>();
      (Object.keys(lists) as TaskList[]).forEach((key) => {
        lists[key] = normalizeList(lists[key], key);
        lists[key].forEach((item) => updates.set(item.id, item));
      });

      return {
        ...state,
        tasks: state.tasks.map((candidate) => updates.get(candidate.id) ?? candidate)
      };
    }),
  reorderTask: (taskId, targetIndex) =>
    set((state) => {
      const task = state.tasks.find((candidate) => candidate.id === taskId);
      if (!task) return state;

      const listTasks = state.tasks.filter((candidate) => candidate.list === task.list);
      const currentIndex = listTasks.findIndex((candidate) => candidate.id === taskId);
      if (currentIndex === -1) return state;

      const reordered = arrayMove(listTasks, currentIndex, targetIndex).map((candidate, index) => ({
        ...candidate,
        orderIndex: index,
        updatedAt: candidate.id === taskId ? now() : candidate.updatedAt
      }));

      const updates = new Map<string, Task>(reordered.map((candidate) => [candidate.id, candidate]));

      return {
        ...state,
        tasks: state.tasks.map((candidate) => updates.get(candidate.id) ?? candidate)
      };
    }),
  getTaskById: (taskId) => get().tasks.find((candidate) => candidate.id === taskId)
}));
