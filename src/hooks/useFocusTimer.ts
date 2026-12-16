import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createDefaultTimerState,
  type FocusDurationMinutes,
  type TimerState,
} from '../types/todo';
import { loadTimerState, saveTimerState } from '../services/storage';
import { formatDurationClock } from '../utils/date';
import { playTimerChime } from '../utils/sound';

export interface UseFocusTimerOptions {
  activeTaskTitle: string | null;
  onFocusComplete: (taskId: string | null, minutes: number) => void;
}

export function useFocusTimer({
  activeTaskTitle,
  onFocusComplete,
}: UseFocusTimerOptions) {
  const initialMountExpiredRef = useRef<{
    expired: boolean;
    mode: TimerState['mode'];
    taskId: string | null;
    minutes: number;
  } | null>(null);

  const [timer, setTimer] = useState<TimerState>(() => {
    const loaded = loadTimerState();
    if (loaded.status === 'running' && loaded.targetEndTimeMs !== null) {
      const remaining = loaded.targetEndTimeMs - Date.now();
      if (remaining <= 0) {
        initialMountExpiredRef.current = {
          expired: true,
          mode: loaded.mode,
          taskId: loaded.activeTaskId,
          minutes: loaded.focusDurationMinutes,
        };
        const completedState: TimerState = {
          ...loaded,
          status: 'completed',
          remainingMs: 0,
          targetEndTimeMs: null,
        };
        saveTimerState(completedState);
        return completedState;
      }
      return { ...loaded, remainingMs: remaining };
    }
    return loaded;
  });

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const onFocusCompleteRef = useRef(onFocusComplete);
  onFocusCompleteRef.current = onFocusComplete;
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const completionFiredRef = useRef<boolean>(false);

  useEffect(() => {
    const mountExpired = initialMountExpiredRef.current;
    if (mountExpired && mountExpired.expired && !completionFiredRef.current) {
      completionFiredRef.current = true;
      if (mountExpired.mode === 'focus') {
        onFocusCompleteRef.current(mountExpired.taskId, mountExpired.minutes);
      }
      if (!isMutedRef.current) {
        playTimerChime();
      }
    }
  }, []);

  useEffect(() => {
    if (timer.status === 'running') {
      const clock = formatDurationClock(timer.remainingMs);
      const label =
        timer.mode === 'break'
          ? 'Nghỉ ngắn'
          : activeTaskTitle || 'Tập trung';
      document.title = `[${clock}] ${label} - Focus Todo`;
    } else {
      document.title = 'Focus Todo';
    }
  }, [activeTaskTitle, timer.mode, timer.remainingMs, timer.status]);

  useEffect(() => {
    if (timer.status !== 'running' || timer.targetEndTimeMs === null) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setTimer((prev) => {
        if (prev.status !== 'running' || prev.targetEndTimeMs === null) {
          return prev;
        }
        const remaining = prev.targetEndTimeMs - Date.now();
        if (remaining <= 0) {
          const completedState: TimerState = {
            ...prev,
            status: 'completed',
            remainingMs: 0,
            targetEndTimeMs: null,
          };
          saveTimerState(completedState);
          if (!completionFiredRef.current) {
            completionFiredRef.current = true;
            if (prev.mode === 'focus') {
              onFocusCompleteRef.current(prev.activeTaskId, prev.focusDurationMinutes);
            }
            if (!isMutedRef.current) {
              playTimerChime();
            }
          }
          return completedState;
        }
        return { ...prev, remainingMs: remaining };
      });
    }, 250);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [timer.status, timer.targetEndTimeMs]);

  const updateAndPersist = useCallback((updater: (prev: TimerState) => TimerState) => {
    setTimer((prev) => {
      const next = updater(prev);
      saveTimerState(next);
      return next;
    });
  }, []);

  const startFocus = useCallback(
    (taskId: string | null) => {
      completionFiredRef.current = false;
      updateAndPersist((prev) => {
        const durationMs = prev.focusDurationMinutes * 60 * 1000;
        return {
          ...prev,
          activeTaskId: taskId,
          mode: 'focus',
          status: 'running',
          remainingMs: durationMs,
          targetEndTimeMs: Date.now() + durationMs,
        };
      });
    },
    [updateAndPersist],
  );

  const pauseTimer = useCallback(() => {
    updateAndPersist((prev) => {
      if (prev.status !== 'running') return prev;
      const remaining = Math.max(
        0,
        (prev.targetEndTimeMs ?? Date.now()) - Date.now(),
      );
      return {
        ...prev,
        status: 'paused',
        remainingMs: remaining,
        targetEndTimeMs: null,
      };
    });
  }, [updateAndPersist]);

  const resumeTimer = useCallback(() => {
    completionFiredRef.current = false;
    updateAndPersist((prev) => {
      if (prev.status !== 'paused') return prev;
      return {
        ...prev,
        status: 'running',
        targetEndTimeMs: Date.now() + prev.remainingMs,
      };
    });
  }, [updateAndPersist]);

  const resetTimer = useCallback(() => {
    completionFiredRef.current = false;
    updateAndPersist((prev) => createDefaultTimerState(prev.focusDurationMinutes));
  }, [updateAndPersist]);

  const startBreak = useCallback(() => {
    completionFiredRef.current = false;
    updateAndPersist((prev) => {
      const breakMs = prev.breakDurationMinutes * 60 * 1000;
      return {
        ...prev,
        mode: 'break',
        status: 'running',
        remainingMs: breakMs,
        targetEndTimeMs: Date.now() + breakMs,
      };
    });
  }, [updateAndPersist]);

  const setFocusDuration = useCallback(
    (minutes: FocusDurationMinutes) => {
      updateAndPersist((prev) => {
        const shouldResetRemaining =
          prev.status === 'idle' || (prev.status === 'completed' && prev.mode === 'focus');
        return {
          ...prev,
          focusDurationMinutes: minutes,
          remainingMs: shouldResetRemaining ? minutes * 60 * 1000 : prev.remainingMs,
        };
      });
    },
    [updateAndPersist],
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const stopIfMatchesTask = useCallback(
    (taskId: string) => {
      updateAndPersist((prev) => {
        if (prev.activeTaskId !== taskId) return prev;
        completionFiredRef.current = false;
        return createDefaultTimerState(prev.focusDurationMinutes);
      });
    },
    [updateAndPersist],
  );

  return {
    timer,
    isMuted,
    startFocus,
    pauseTimer,
    resumeTimer,
    resetTimer,
    startBreak,
    setFocusDuration,
    toggleMute,
    stopIfMatchesTask,
  };
}
