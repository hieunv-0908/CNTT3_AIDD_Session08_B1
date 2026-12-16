import { describe, expect, it } from 'vitest';
import type { AppStorageData, Task } from '../types/todo';
import { MAX_BACKUP_FILE_BYTES } from '../types/todo';
import {
  applyBackupImport,
  buildBackupFilename,
  validateAndParseBackup,
} from './backup';

const task = (id: string, isPinnedTop3 = false): Task => ({
  id,
  title: `Task ${id}`,
  note: '',
  priority: 'medium',
  dueDate: null,
  isPinnedTop3,
  status: 'todo',
  focusMinutesSpent: 0,
  createdAt: '2026-12-15T01:00:00.000Z',
  updatedAt: '2026-12-15T01:00:00.000Z',
  completedAt: null,
});

describe('backup service', () => {
  it('builds exact backup filename and rejects files larger than 5MB or malformed JSON', () => {
    expect(buildBackupFilename('2026-12-15')).toBe('focus-todo-backup-2026-12-15.json');
    expect(validateAndParseBackup('{}', MAX_BACKUP_FILE_BYTES + 1).ok).toBe(false);
    expect(validateAndParseBackup('{bad').ok).toBe(false);
    expect(validateAndParseBackup(JSON.stringify({ schemaVersion: 99, tasks: [] })).ok).toBe(false);
  });

  it('defaults missing focusLogs to [] and validates focusLogs entries when present', () => {
    const minimal = JSON.stringify({
      schemaVersion: 1,
      tasks: [{ id: '1', title: 'Valid', status: 'todo', priority: 'high' }],
    });
    const parsed = validateAndParseBackup(minimal);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.focusLogs).toEqual([]);
      expect(parsed.payload.tasks[0].note).toBe('');
    }

    const badLogs = JSON.stringify({
      schemaVersion: 1,
      tasks: [],
      focusLogs: [{ id: 'f1', date: 'bad-date', minutes: -5 }],
    });
    expect(validateAndParseBackup(badLogs).ok).toBe(false);
  });

  it('merges tasks and focusLogs without duplicate IDs and clamps Top 3 to max 3', () => {
    const current: AppStorageData = {
      schemaVersion: 1,
      lastActiveDate: '2026-12-15',
      tasks: [task('1', true), task('2', true)],
      focusLogs: [
        {
          id: 'l1',
          taskId: '1',
          date: '2026-12-15',
          minutes: 25,
          completedAt: '2026-12-15T03:00:00.000Z',
        },
      ],
    };
    const incoming = {
      schemaVersion: 1 as const,
      exportedAt: '2026-12-15T05:00:00.000Z',
      tasks: [task('1', true), task('3', true), task('4', true)],
      focusLogs: [
        {
          id: 'l1',
          taskId: '1',
          date: '2026-12-15',
          minutes: 25,
          completedAt: '2026-12-15T03:00:00.000Z',
        },
        {
          id: 'l2',
          taskId: '3',
          date: '2026-12-15',
          minutes: 15,
          completedAt: '2026-12-15T04:00:00.000Z',
        },
      ],
    };

    const merged = applyBackupImport(current, incoming, 'merge');
    expect(merged.data.tasks.map((t) => t.id)).toEqual(['1', '2', '3', '4']);
    expect(merged.data.tasks.filter((t) => t.isPinnedTop3).map((t) => t.id)).toEqual(['1', '2', '3']);
    expect(merged.unpinnedOverflowCount).toBe(1);
    expect(merged.data.focusLogs.map((l) => l.id)).toEqual(['l1', 'l2']);
  });
});
