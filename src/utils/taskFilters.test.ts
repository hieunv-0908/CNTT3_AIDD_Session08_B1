import { describe, expect, it } from 'vitest';
import type { FocusLog, Task } from '../types/todo';
import {
  canPinTaskToTop3,
  computeDailyProgress,
  computeWeeklyPulse,
  getSmartViewCounts,
  getTodayTop3Tasks,
  getVisibleTaskList,
  sortTasks,
} from './taskFilters';

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Task',
  note: '',
  priority: 'medium',
  dueDate: null,
  isPinnedTop3: false,
  status: 'todo',
  focusMinutesSpent: 0,
  createdAt: '2026-12-15T01:00:00.000Z',
  updatedAt: '2026-12-15T01:00:00.000Z',
  completedAt: null,
  ...overrides,
});

describe('taskFilters & stats', () => {
  const today = '2026-12-15';

  it('computes smart view counts and excludes pinned tasks from lower list only on today view', () => {
    const tasks: Task[] = [
      makeTask({ id: '1', title: 'Pinned today', dueDate: today, isPinnedTop3: true }),
      makeTask({ id: '2', title: 'Unpinned today', dueDate: today, isPinnedTop3: false }),
      makeTask({ id: '3', title: 'Pinned overdue', dueDate: '2026-12-14', isPinnedTop3: true }),
      makeTask({ id: '4', title: 'Upcoming', dueDate: '2026-12-18' }),
      makeTask({ id: '5', title: 'No due todo', dueDate: null }),
      makeTask({ id: '6', title: 'Done item', status: 'done', completedAt: '2026-12-15T04:00:00.000Z' }),
    ];

    expect(getSmartViewCounts(tasks, today)).toEqual({
      today: 3,
      overdue: 1,
      upcoming: 1,
      all: 5,
      done: 1,
    });

    expect(getTodayTop3Tasks(tasks).map((t) => t.id)).toEqual(['1', '3']);
    expect(getVisibleTaskList(tasks, 'today', today, '', false).map((t) => t.id)).toEqual(['2']);
    expect(getVisibleTaskList(tasks, 'overdue', today, '', false).map((t) => t.id)).toEqual(['3']);
  });

  it('sorts todo views by status, dueDate asc (nulls last), priority desc, createdAt desc', () => {
    const tasks = [
      makeTask({ id: 'no-due-high', priority: 'high', dueDate: null, createdAt: '2026-12-15T05:00:00.000Z' }),
      makeTask({ id: 'today-low', priority: 'low', dueDate: today }),
      makeTask({ id: 'today-high-old', priority: 'high', dueDate: today, createdAt: '2026-12-15T01:00:00.000Z' }),
      makeTask({ id: 'today-high-new', priority: 'high', dueDate: today, createdAt: '2026-12-15T02:00:00.000Z' }),
      makeTask({ id: 'overdue-low', priority: 'low', dueDate: '2026-12-14' }),
    ];

    expect(sortTasks(tasks, 'all').map((t) => t.id)).toEqual([
      'overdue-low',
      'today-high-new',
      'today-high-old',
      'today-low',
      'no-due-high',
    ]);
  });

  it('enforces max 3 pinned tasks', () => {
    const tasks = [
      makeTask({ id: '1', isPinnedTop3: true }),
      makeTask({ id: '2', isPinnedTop3: true }),
      makeTask({ id: '3', isPinnedTop3: true }),
      makeTask({ id: '4', isPinnedTop3: false }),
    ];
    expect(canPinTaskToTop3(tasks, '4').allowed).toBe(false);
    expect(canPinTaskToTop3(tasks, '1').allowed).toBe(true);
  });

  it('computes todayCohort progress and 7-day pulse accurately', () => {
    const completedLocal = new Date(2026, 11, 15, 10, 0, 0).toISOString();
    const prevDayLocal = new Date(2026, 11, 14, 15, 0, 0).toISOString();
    const tasks = [
      makeTask({ id: '1', dueDate: today, status: 'done', completedAt: completedLocal }),
      makeTask({ id: '2', dueDate: null, isPinnedTop3: true, status: 'todo' }),
      makeTask({ id: '3', dueDate: null, status: 'done', completedAt: completedLocal }),
      makeTask({ id: '4', dueDate: '2026-12-14', status: 'done', completedAt: prevDayLocal }),
    ];
    const logs: FocusLog[] = [
      { id: 'l1', taskId: '1', date: today, minutes: 25, completedAt: completedLocal },
      { id: 'l2', taskId: '4', date: '2026-12-14', minutes: 45, completedAt: prevDayLocal },
    ];

    expect(computeDailyProgress(tasks, logs, today)).toEqual({
      completedToday: 2,
      totalToday: 3,
      percent: 67,
      focusMinutesToday: 25,
    });

    const pulse = computeWeeklyPulse(tasks, logs, today);
    expect(pulse).toHaveLength(7);
    expect(pulse[5]).toMatchObject({ dateKey: '2026-12-14', completedCount: 1, focusMinutes: 45 });
    expect(pulse[6]).toMatchObject({ dateKey: '2026-12-15', completedCount: 2, focusMinutes: 25 });
  });
});
