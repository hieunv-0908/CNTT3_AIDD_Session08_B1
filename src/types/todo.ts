export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'done';
export type SmartView = 'today' | 'overdue' | 'upcoming' | 'all' | 'done';

export interface Task {
  id: string;
  title: string;
  note: string;
  priority: Priority;
  dueDate: string | null;
  isPinnedTop3: boolean;
  status: TaskStatus;
  focusMinutesSpent: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface FocusLog {
  id: string;
  taskId: string | null;
  date: string;
  minutes: number;
  completedAt: string;
}

export type TimerMode = 'focus' | 'break';
export type TimerRunStatus = 'idle' | 'running' | 'paused' | 'completed';
export type FocusDurationMinutes = 15 | 25 | 45;

export interface TimerState {
  activeTaskId: string | null;
  mode: TimerMode;
  status: TimerRunStatus;
  focusDurationMinutes: FocusDurationMinutes;
  breakDurationMinutes: 5;
  remainingMs: number;
  targetEndTimeMs: number | null;
}

export interface AppStorageData {
  schemaVersion: 1;
  lastActiveDate: string;
  tasks: Task[];
  focusLogs: FocusLog[];
}

export interface DailyProgress {
  completedToday: number;
  totalToday: number;
  percent: number;
  focusMinutesToday: number;
}

export interface WeeklyDayStat {
  dateKey: string;
  label: string;
  completedCount: number;
  focusMinutes: number;
}

export interface UndoPayload {
  task: Task;
  hadTop3SlotLost?: boolean;
}

export type ImportMode = 'replace' | 'merge';

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  tasks: Task[];
  focusLogs: FocusLog[];
}

export type StorageWarningKind = 'corrupted' | 'quota' | null;

export const APP_STORAGE_KEY = 'todolist_app_v1';
export const TIMER_STORAGE_KEY = 'todolist_timer_v1';
export const CORRUPTED_BACKUP_KEY = 'todolist_app_v1_corrupted_backup';
export const CURRENT_SCHEMA_VERSION = 1 as const;
export const MAX_TOP3_PINNED = 3;
export const MAX_TITLE_LENGTH = 160;
export const MAX_NOTE_LENGTH = 500;
export const MAX_BACKUP_FILE_BYTES = 5 * 1024 * 1024;
export const UNDO_TIMEOUT_MS = 5000;

export function createDefaultTimerState(
  focusDurationMinutes: FocusDurationMinutes = 25,
): TimerState {
  return {
    activeTaskId: null,
    mode: 'focus',
    status: 'idle',
    focusDurationMinutes,
    breakDurationMinutes: 5,
    remainingMs: focusDurationMinutes * 60 * 1000,
    targetEndTimeMs: null,
  };
}
