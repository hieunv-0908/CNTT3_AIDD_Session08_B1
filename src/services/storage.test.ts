import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  APP_STORAGE_KEY,
  CORRUPTED_BACKUP_KEY,
  CURRENT_SCHEMA_VERSION,
} from '../types/todo';
import { loadAppData, saveAppData } from './storage';

describe('storage service', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('preserves corrupted JSON into backup key and returns safe empty state with warning', () => {
    localStorage.setItem(APP_STORAGE_KEY, '{broken-json');
    const res = loadAppData('2026-12-15');
    expect(res.corruptedWarning).toBe(true);
    expect(res.data).toEqual({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastActiveDate: '2026-12-15',
      tasks: [],
      focusLogs: [],
    });
    expect(localStorage.getItem(CORRUPTED_BACKUP_KEY)).toBe('{broken-json');
  });

  it('catches QuotaExceededError on save without throwing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      const err = new DOMException('Quota exceeded', 'QuotaExceededError');
      throw err;
    });
    const res = saveAppData({
      schemaVersion: 1,
      lastActiveDate: '2026-12-15',
      tasks: [],
      focusLogs: [],
    });
    expect(res).toEqual({ ok: false, quotaExceeded: true });
  });
});
