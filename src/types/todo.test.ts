import { describe, expect, it } from 'vitest';
import {
  APP_STORAGE_KEY,
  CORRUPTED_BACKUP_KEY,
  CURRENT_SCHEMA_VERSION,
  MAX_BACKUP_FILE_BYTES,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_TOP3_PINNED,
  TIMER_STORAGE_KEY,
  UNDO_TIMEOUT_MS,
  createDefaultTimerState,
} from './todo';

describe('todo domain constants', () => {
  it('exposes exact spec storage keys and limits', () => {
    expect(APP_STORAGE_KEY).toBe('todolist_app_v1');
    expect(TIMER_STORAGE_KEY).toBe('todolist_timer_v1');
    expect(CORRUPTED_BACKUP_KEY).toBe('todolist_app_v1_corrupted_backup');
    expect(CURRENT_SCHEMA_VERSION).toBe(1);
    expect(MAX_TOP3_PINNED).toBe(3);
    expect(MAX_TITLE_LENGTH).toBe(160);
    expect(MAX_NOTE_LENGTH).toBe(500);
    expect(MAX_BACKUP_FILE_BYTES).toBe(5 * 1024 * 1024);
    expect(UNDO_TIMEOUT_MS).toBe(5000);
  });

  it('creates default 25-minute idle timer state', () => {
    const timer = createDefaultTimerState();
    expect(timer).toEqual({
      activeTaskId: null,
      mode: 'focus',
      status: 'idle',
      focusDurationMinutes: 25,
      breakDurationMinutes: 5,
      remainingMs: 25 * 60 * 1000,
      targetEndTimeMs: null,
    });
  });
});
