import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_STORAGE_KEY } from '../types/todo';
import { useTodoStore } from './useTodoStore';

describe('useTodoStore', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('auto-assigns today dueDate when quick-adding on today view and switches from done view', () => {
    const { result } = renderHook(() => useTodoStore());
    expect(result.current.activeView).toBe('today');

    act(() => {
      const res = result.current.addTask({ title: '  Viết spec  ' });
      expect(res.ok).toBe(true);
    });
    expect(result.current.tasks[0].title).toBe('Viết spec');
    expect(result.current.tasks[0].dueDate).toBe('2026-12-15');

    act(() => result.current.setActiveView('done'));
    act(() => {
      result.current.addTask({ title: 'Việc mới từ tab done' });
    });
    expect(result.current.activeView).toBe('all');
    expect(result.current.tasks).toHaveLength(2);
  });

  it('rejects empty or whitespace title on add and update', () => {
    const { result } = renderHook(() => useTodoStore());
    act(() => {
      expect(result.current.addTask({ title: '   ' }).ok).toBe(false);
    });
    expect(result.current.tasks).toHaveLength(0);

    act(() => {
      result.current.addTask({ title: 'Valid title' });
    });
    const id = result.current.tasks[0].id;
    act(() => {
      expect(result.current.updateTask(id, { title: '   ' }).ok).toBe(false);
    });
    expect(result.current.tasks[0].title).toBe('Valid title');
  });

  it('supports 5s undo on delete and drops pinned flag if 3 slots filled meanwhile', () => {
    const { result } = renderHook(() => useTodoStore());
    act(() => {
      result.current.addTask({ title: 'A' });
      result.current.addTask({ title: 'B' });
      result.current.addTask({ title: 'C' });
      result.current.addTask({ title: 'D' });
    });
    const [d, c, b, a] = result.current.tasks;
    act(() => {
      result.current.togglePinTop3(a.id);
      result.current.togglePinTop3(b.id);
      result.current.togglePinTop3(c.id);
      result.current.deleteTask(a.id);
    });
    expect(result.current.undoState?.task.id).toBe(a.id);

    act(() => {
      result.current.togglePinTop3(d.id);
      result.current.undoDelete();
    });
    const restoredA = result.current.tasks.find((t) => t.id === a.id);
    expect(restoredA).toBeDefined();
    expect(restoredA?.isPinnedTop3).toBe(false);

    act(() => {
      result.current.deleteTask(b.id);
      vi.advanceTimersByTime(5001);
    });
    expect(result.current.undoState).toBeNull();
  });

  it('unpins only completed Top 3 tasks on new day rollover', () => {
    localStorage.setItem(
      APP_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        lastActiveDate: '2026-12-14',
        tasks: [
          {
            id: 'done-top',
            title: 'Done yesterday',
            note: '',
            priority: 'medium',
            dueDate: '2026-12-14',
            isPinnedTop3: true,
            status: 'done',
            focusMinutesSpent: 25,
            createdAt: '2026-12-14T02:00:00.000Z',
            updatedAt: '2026-12-14T03:00:00.000Z',
            completedAt: '2026-12-14T03:00:00.000Z',
          },
          {
            id: 'todo-top',
            title: 'Carry over',
            note: '',
            priority: 'high',
            dueDate: '2026-12-14',
            isPinnedTop3: true,
            status: 'todo',
            focusMinutesSpent: 0,
            createdAt: '2026-12-14T02:00:00.000Z',
            updatedAt: '2026-12-14T02:00:00.000Z',
            completedAt: null,
          },
        ],
        focusLogs: [],
      }),
    );

    const { result } = renderHook(() => useTodoStore());
    expect(result.current.tasks.find((t) => t.id === 'done-top')?.isPinnedTop3).toBe(false);
    expect(result.current.tasks.find((t) => t.id === 'todo-top')?.isPinnedTop3).toBe(true);
  });
});
