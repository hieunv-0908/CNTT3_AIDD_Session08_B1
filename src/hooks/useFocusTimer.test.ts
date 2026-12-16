import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIMER_STORAGE_KEY } from '../types/todo';
import { useFocusTimer } from './useFocusTimer';

describe('useFocusTimer', () => {
  beforeEach(() => {
    localStorage.clear();
    document.title = 'Focus Todo';
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down using real timestamps, updates document.title, and logs completion', () => {
    const onFocusComplete = vi.fn();
    const { result } = renderHook(() =>
      useFocusTimer({ activeTaskTitle: 'Viết báo cáo', onFocusComplete }),
    );

    act(() => result.current.setFocusDuration(15));
    act(() => result.current.startFocus('t1'));

    expect(result.current.timer.status).toBe('running');
    expect(document.title).toBe('[15:00] Viết báo cáo - Focus Todo');

    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000 + 300);
    });

    expect(result.current.timer.status).toBe('completed');
    expect(onFocusComplete).toHaveBeenCalledWith('t1', 15);
    expect(document.title).toBe('Focus Todo');
  });

  it('finalizes an expired running session immediately on mount after reload', () => {
    const pastEnd = Date.now() - 1000;
    localStorage.setItem(
      TIMER_STORAGE_KEY,
      JSON.stringify({
        activeTaskId: 't2',
        mode: 'focus',
        status: 'running',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
        remainingMs: 5000,
        targetEndTimeMs: pastEnd,
      }),
    );

    const onFocusComplete = vi.fn();
    const { result } = renderHook(() =>
      useFocusTimer({ activeTaskTitle: 'Task cũ', onFocusComplete }),
    );

    expect(result.current.timer.status).toBe('completed');
    expect(onFocusComplete).toHaveBeenCalledWith('t2', 25);
  });

  it('resets to idle if active task is deleted or marked done', () => {
    const onFocusComplete = vi.fn();
    const { result } = renderHook(() =>
      useFocusTimer({ activeTaskTitle: 'Task A', onFocusComplete }),
    );

    act(() => result.current.startFocus('t1'));
    act(() => result.current.stopIfMatchesTask('t1'));

    expect(result.current.timer.status).toBe('idle');
    expect(result.current.timer.activeTaskId).toBeNull();
    expect(onFocusComplete).not.toHaveBeenCalled();
  });
});
