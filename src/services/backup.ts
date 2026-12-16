import {
  CURRENT_SCHEMA_VERSION,
  MAX_BACKUP_FILE_BYTES,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_TOP3_PINNED,
  type AppStorageData,
  type BackupPayload,
  type FocusLog,
  type ImportMode,
  type Priority,
  type Task,
  type TaskStatus,
} from '../types/todo';

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizePriority(value: unknown): Priority {
  if (value === 'high' || value === 'medium' || value === 'low') return value;
  return 'medium';
}

function normalizeStatus(value: unknown): TaskStatus {
  if (value === 'done' || value === 'todo') return value;
  return 'todo';
}

function normalizeTask(raw: unknown): Task | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) return null;
  if (typeof raw.title !== 'string') return null;

  const trimmedTitle = raw.title.trim().slice(0, MAX_TITLE_LENGTH);
  if (trimmedTitle.length === 0) return null;

  const nowIso = new Date().toISOString();
  const note = typeof raw.note === 'string' ? raw.note.slice(0, MAX_NOTE_LENGTH) : '';
  const dueDate =
    typeof raw.dueDate === 'string' && DATE_KEY_RE.test(raw.dueDate) ? raw.dueDate : null;
  const status = normalizeStatus(raw.status);
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : nowIso;
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt;
  const completedAt =
    status === 'done'
      ? typeof raw.completedAt === 'string'
        ? raw.completedAt
        : updatedAt
      : null;

  return {
    id: raw.id,
    title: trimmedTitle,
    note,
    priority: normalizePriority(raw.priority),
    dueDate,
    isPinnedTop3: Boolean(raw.isPinnedTop3),
    status,
    focusMinutesSpent:
      typeof raw.focusMinutesSpent === 'number' &&
      Number.isFinite(raw.focusMinutesSpent) &&
      raw.focusMinutesSpent >= 0
        ? raw.focusMinutesSpent
        : 0,
    createdAt,
    updatedAt,
    completedAt,
  };
}

function normalizeFocusLog(raw: unknown): FocusLog | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) return null;
  if (typeof raw.date !== 'string' || !DATE_KEY_RE.test(raw.date)) return null;
  if (typeof raw.minutes !== 'number' || !Number.isFinite(raw.minutes) || raw.minutes <= 0) {
    return null;
  }

  return {
    id: raw.id,
    taskId: typeof raw.taskId === 'string' ? raw.taskId : null,
    date: raw.date,
    minutes: raw.minutes,
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : new Date().toISOString(),
  };
}

export function createBackupPayload(data: AppStorageData): BackupPayload {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tasks: data.tasks,
    focusLogs: data.focusLogs,
  };
}

export function buildBackupFilename(todayKey: string): string {
  return `focus-todo-backup-${todayKey}.json`;
}

export function validateAndParseBackup(
  rawText: string,
  fileSizeBytes?: number,
): { ok: true; payload: BackupPayload } | { ok: false; error: string } {
  if (typeof fileSizeBytes === 'number' && fileSizeBytes > MAX_BACKUP_FILE_BYTES) {
    return { ok: false, error: 'Tệp sao lưu vượt quá giới hạn 5MB.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Tệp không phải định dạng JSON hợp lệ.' };
  }

  if (!isRecord(parsed) || parsed.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    return { ok: false, error: 'Phiên bản schema sao lưu không được hỗ trợ.' };
  }

  if (!Array.isArray(parsed.tasks)) {
    return { ok: false, error: 'Tệp sao lưu thiếu danh sách công việc (tasks).' };
  }

  const tasks: Task[] = [];
  for (const item of parsed.tasks) {
    const normalized = normalizeTask(item);
    if (!normalized) {
      return { ok: false, error: 'Có công việc không hợp lệ trong tệp sao lưu.' };
    }
    tasks.push(normalized);
  }

  const rawLogs = parsed.focusLogs === undefined ? [] : parsed.focusLogs;
  if (!Array.isArray(rawLogs)) {
    return { ok: false, error: 'Trường focusLogs trong tệp sao lưu không hợp lệ.' };
  }

  const focusLogs: FocusLog[] = [];
  for (const logItem of rawLogs) {
    const normalized = normalizeFocusLog(logItem);
    if (!normalized) {
      return { ok: false, error: 'Có bản ghi focusLogs không hợp lệ trong tệp sao lưu.' };
    }
    focusLogs.push(normalized);
  }

  return {
    ok: true,
    payload: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      exportedAt:
        typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      tasks,
      focusLogs,
    },
  };
}

function clampTop3Tasks(tasks: Task[]): { tasks: Task[]; unpinnedOverflowCount: number } {
  let pinnedCount = 0;
  let unpinnedOverflowCount = 0;

  const clamped = tasks.map((task) => {
    if (!task.isPinnedTop3) return task;
    if (pinnedCount < MAX_TOP3_PINNED) {
      pinnedCount += 1;
      return task;
    }
    unpinnedOverflowCount += 1;
    return { ...task, isPinnedTop3: false };
  });

  return { tasks: clamped, unpinnedOverflowCount };
}

export function applyBackupImport(
  current: AppStorageData,
  incoming: BackupPayload,
  mode: ImportMode,
): { data: AppStorageData; unpinnedOverflowCount: number } {
  if (mode === 'replace') {
    const clamped = clampTop3Tasks(incoming.tasks);
    return {
      data: {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        lastActiveDate: current.lastActiveDate,
        tasks: clamped.tasks,
        focusLogs: [...incoming.focusLogs],
      },
      unpinnedOverflowCount: clamped.unpinnedOverflowCount,
    };
  }

  const existingTaskIds = new Set(current.tasks.map((task) => task.id));
  const mergedTasks = [
    ...current.tasks,
    ...incoming.tasks.filter((task) => !existingTaskIds.has(task.id)),
  ];

  const existingLogIds = new Set(current.focusLogs.map((log) => log.id));
  const mergedLogs = [
    ...current.focusLogs,
    ...incoming.focusLogs.filter((log) => !existingLogIds.has(log.id)),
  ];

  const clamped = clampTop3Tasks(mergedTasks);
  return {
    data: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastActiveDate: current.lastActiveDate,
      tasks: clamped.tasks,
      focusLogs: mergedLogs,
    },
    unpinnedOverflowCount: clamped.unpinnedOverflowCount,
  };
}
