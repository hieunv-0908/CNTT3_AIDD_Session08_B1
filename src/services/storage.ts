import {
  APP_STORAGE_KEY,
  CORRUPTED_BACKUP_KEY,
  CURRENT_SCHEMA_VERSION,
  TIMER_STORAGE_KEY,
  createDefaultTimerState,
  type AppStorageData,
  type TimerState,
} from '../types/todo';

function createEmptyAppData(todayKey: string): AppStorageData {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastActiveDate: todayKey,
    tasks: [],
    focusLogs: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function loadAppData(todayKey: string): {
  data: AppStorageData;
  corruptedWarning: boolean;
} {
  try {
    const raw = localStorage.getItem(APP_STORAGE_KEY);
    if (!raw) {
      return { data: createEmptyAppData(todayKey), corruptedWarning: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      parsed.schemaVersion !== CURRENT_SCHEMA_VERSION ||
      !Array.isArray(parsed.tasks)
    ) {
      localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
      return { data: createEmptyAppData(todayKey), corruptedWarning: true };
    }

    const focusLogs = Array.isArray(parsed.focusLogs) ? parsed.focusLogs : [];
    const lastActiveDate =
      typeof parsed.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastActiveDate)
        ? parsed.lastActiveDate
        : todayKey;

    return {
      data: {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        lastActiveDate,
        tasks: parsed.tasks as AppStorageData['tasks'],
        focusLogs: focusLogs as AppStorageData['focusLogs'],
      },
      corruptedWarning: false,
    };
  } catch {
    try {
      const raw = localStorage.getItem(APP_STORAGE_KEY);
      if (raw) {
        localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
      }
    } catch {
      // Ignore secondary storage errors when backing up corrupted payload.
    }
    return { data: createEmptyAppData(todayKey), corruptedWarning: true };
  }
}

export function saveAppData(data: AppStorageData): {
  ok: boolean;
  quotaExceeded?: boolean;
} {
  try {
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    if (
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')
    ) {
      return { ok: false, quotaExceeded: true };
    }
    return { ok: false };
  }
}

export function loadTimerState(): TimerState {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return createDefaultTimerState();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return createDefaultTimerState();

    const duration =
      parsed.focusDurationMinutes === 15 ||
      parsed.focusDurationMinutes === 25 ||
      parsed.focusDurationMinutes === 45
        ? parsed.focusDurationMinutes
        : 25;

    const mode = parsed.mode === 'break' ? 'break' : 'focus';
    const status =
      parsed.status === 'running' ||
      parsed.status === 'paused' ||
      parsed.status === 'completed'
        ? parsed.status
        : 'idle';

    return {
      activeTaskId: typeof parsed.activeTaskId === 'string' ? parsed.activeTaskId : null,
      mode,
      status,
      focusDurationMinutes: duration,
      breakDurationMinutes: 5,
      remainingMs:
        typeof parsed.remainingMs === 'number' && Number.isFinite(parsed.remainingMs)
          ? Math.max(0, parsed.remainingMs)
          : duration * 60 * 1000,
      targetEndTimeMs:
        typeof parsed.targetEndTimeMs === 'number' && Number.isFinite(parsed.targetEndTimeMs)
          ? parsed.targetEndTimeMs
          : null,
    };
  } catch {
    return createDefaultTimerState();
  }
}

export function saveTimerState(timer: TimerState): void {
  try {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
  } catch {
    // Timer state persistence failure should not crash active timer UI.
  }
}
