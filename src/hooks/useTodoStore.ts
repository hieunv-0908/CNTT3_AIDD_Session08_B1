import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CURRENT_SCHEMA_VERSION,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_TOP3_PINNED,
  UNDO_TIMEOUT_MS,
  type AppStorageData,
  type BackupPayload,
  type FocusLog,
  type ImportMode,
  type Priority,
  type SmartView,
  type StorageWarningKind,
  type Task,
  type UndoPayload,
} from '../types/todo';
import { applyBackupImport } from '../services/backup';
import { loadAppData, saveAppData } from '../services/storage';
import { getLocalDateKey } from '../utils/date';
import { canPinTaskToTop3 } from '../utils/taskFilters';

export interface AddTaskInput {
  title: string;
  note?: string;
  priority?: Priority;
  dueDate?: string | null;
  isPinnedTop3?: boolean;
}

export interface UpdateTaskPatch {
  title?: string;
  note?: string;
  priority?: Priority;
  dueDate?: string | null;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function applyDayRollover(data: AppStorageData, todayKey: string): AppStorageData {
  if (data.lastActiveDate === todayKey) return data;
  return {
    ...data,
    lastActiveDate: todayKey,
    tasks: data.tasks.map((task) =>
      task.isPinnedTop3 && task.status === 'done'
        ? { ...task, isPinnedTop3: false }
        : task,
    ),
  };
}

export function useTodoStore() {
  const [todayKey] = useState<string>(() => getLocalDateKey());
  const initialLoadRef = useRef<{
    data: AppStorageData;
    corruptedWarning: boolean;
  } | null>(null);

  if (!initialLoadRef.current) {
    const loaded = loadAppData(todayKey);
    initialLoadRef.current = {
      data: applyDayRollover(loaded.data, todayKey),
      corruptedWarning: loaded.corruptedWarning,
    };
  }

  const [appData, setAppData] = useState<AppStorageData>(initialLoadRef.current.data);
  const [activeView, setActiveView] = useState<SmartView>('today');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [includeDoneInToday, setIncludeDoneInToday] = useState<boolean>(false);
  const [undoState, setUndoState] = useState<UndoPayload | null>(null);
  const [storageWarning, setStorageWarning] = useState<StorageWarningKind>(
    initialLoadRef.current.corruptedWarning ? 'corrupted' : null,
  );
  const [top3Notice, setTop3Notice] = useState<string | null>(null);

  const undoTimerRef = useRef<number | null>(null);
  const hasMountedRef = useRef(false);
  const apiHydratedRef = useRef(false);

  const isTestEnv =
    (import.meta as { env?: { MODE?: string } }).env?.MODE === 'test';

  useEffect(() => {
    if (isTestEnv || typeof fetch !== 'function') {
      apiHydratedRef.current = true;
      return;
    }

    let cancelled = false;
    const shouldHydrateFromServer =
      initialLoadRef.current?.data.tasks.length === 0 &&
      initialLoadRef.current?.data.focusLogs.length === 0;

    if (!shouldHydrateFromServer) {
      apiHydratedRef.current = true;
      return;
    }

    fetch('/api/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((remote: AppStorageData | null) => {
        if (cancelled || !remote || !Array.isArray(remote.tasks)) return;
        if (remote.tasks.length > 0 || remote.focusLogs?.length > 0) {
          setAppData(applyDayRollover(remote, todayKey));
        }
      })
      .catch(() => {
        // Offline / pure SPA mode: ignore API errors gracefully.
      })
      .finally(() => {
        apiHydratedRef.current = true;
      });

    return () => {
      cancelled = true;
    };
  }, [todayKey]);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (initialLoadRef.current?.corruptedWarning) {
        return;
      }
    }
    const result = saveAppData(appData);
    if (!result.ok && result.quotaExceeded) {
      setStorageWarning('quota');
    }
    if (
      apiHydratedRef.current &&
      !isTestEnv &&
      typeof fetch === 'function'
    ) {
      void fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(appData),
      }).catch(() => {
        // Ignore network sync errors in offline/pure SPA mode.
      });
    }
  }, [appData]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const clearUndoTimer = useCallback(() => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  const addTask = useCallback(
    (input: AddTaskInput): ActionResult => {
      const trimmedTitle = input.title.trim();
      if (trimmedTitle.length === 0) {
        return { ok: false, error: 'Tiêu đề công việc không được để trống.' };
      }
      if (trimmedTitle.length > MAX_TITLE_LENGTH) {
        return {
          ok: false,
          error: `Tiêu đề tối đa ${MAX_TITLE_LENGTH} ký tự.`,
        };
      }

      const note = input.note ?? '';
      if (note.length > MAX_NOTE_LENGTH) {
        return {
          ok: false,
          error: `Ghi chú tối đa ${MAX_NOTE_LENGTH} ký tự.`,
        };
      }

      if (input.isPinnedTop3) {
        const pinnedCount = appData.tasks.filter((t) => t.isPinnedTop3).length;
        if (pinnedCount >= MAX_TOP3_PINNED) {
          return {
            ok: false,
            error: `Tối đa ${MAX_TOP3_PINNED} việc trong Tập trung hôm nay.`,
          };
        }
      }

      const nowIso = new Date().toISOString();
      const resolvedDueDate =
        input.dueDate !== undefined
          ? input.dueDate
          : activeView === 'today'
            ? todayKey
            : null;

      const newTask: Task = {
        id: createId(),
        title: trimmedTitle,
        note,
        priority: input.priority ?? 'medium',
        dueDate: resolvedDueDate,
        isPinnedTop3: Boolean(input.isPinnedTop3),
        status: 'todo',
        focusMinutesSpent: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
      };

      setAppData((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));

      if (activeView === 'done') {
        setActiveView('all');
      }

      return { ok: true };
    },
    [activeView, appData.tasks, todayKey],
  );

  const updateTask = useCallback((id: string, patch: UpdateTaskPatch): ActionResult => {
    if (patch.title !== undefined) {
      const trimmed = patch.title.trim();
      if (trimmed.length === 0) {
        return { ok: false, error: 'Tiêu đề công việc không được để trống.' };
      }
      if (trimmed.length > MAX_TITLE_LENGTH) {
        return {
          ok: false,
          error: `Tiêu đề tối đa ${MAX_TITLE_LENGTH} ký tự.`,
        };
      }
    }

    if (patch.note !== undefined && patch.note.length > MAX_NOTE_LENGTH) {
      return {
        ok: false,
        error: `Ghi chú tối đa ${MAX_NOTE_LENGTH} ký tự.`,
      };
    }

    const nowIso = new Date().toISOString();
    setAppData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== id) return task;
        return {
          ...task,
          title: patch.title !== undefined ? patch.title.trim() : task.title,
          note: patch.note !== undefined ? patch.note : task.note,
          priority: patch.priority !== undefined ? patch.priority : task.priority,
          dueDate: patch.dueDate !== undefined ? patch.dueDate : task.dueDate,
          updatedAt: nowIso,
        };
      }),
    }));

    return { ok: true };
  }, []);

  const toggleTaskStatus = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setAppData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== id) return task;
        const nextStatus = task.status === 'todo' ? 'done' : 'todo';
        return {
          ...task,
          status: nextStatus,
          completedAt: nextStatus === 'done' ? nowIso : null,
          updatedAt: nowIso,
        };
      }),
    }));
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      const target = appData.tasks.find((task) => task.id === id);
      if (!target) return;

      clearUndoTimer();
      setAppData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((task) => task.id !== id),
      }));
      setUndoState({ task: target });

      undoTimerRef.current = window.setTimeout(() => {
        setUndoState(null);
        undoTimerRef.current = null;
      }, UNDO_TIMEOUT_MS);
    },
    [appData.tasks, clearUndoTimer],
  );

  const undoDelete = useCallback(() => {
    if (!undoState) return;
    clearUndoTimer();

    const taskToRestore = undoState.task;
    setAppData((prev) => {
      const pinnedCount = prev.tasks.filter((t) => t.isPinnedTop3).length;
      const shouldDropPin = taskToRestore.isPinnedTop3 && pinnedCount >= MAX_TOP3_PINNED;
      const restored: Task = shouldDropPin
        ? { ...taskToRestore, isPinnedTop3: false }
        : taskToRestore;

      if (shouldDropPin) {
        setTop3Notice(
          'Đã khôi phục công việc, nhưng Top 3 hiện đã đủ 3 việc nên tạm gỡ ghim.',
        );
      }

      return {
        ...prev,
        tasks: [restored, ...prev.tasks.filter((t) => t.id !== restored.id)],
      };
    });
    setUndoState(null);
  }, [clearUndoTimer, undoState]);

  const dismissUndo = useCallback(() => {
    clearUndoTimer();
    setUndoState(null);
  }, [clearUndoTimer]);

  const clearDoneTasks = useCallback(() => {
    setAppData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.status !== 'done'),
    }));
  }, []);

  const togglePinTop3 = useCallback(
    (id: string): ActionResult => {
      const check = canPinTaskToTop3(appData.tasks, id);
      if (!check.allowed) {
        setTop3Notice(check.reason ?? null);
        return { ok: false, error: check.reason };
      }

      setTop3Notice(null);
      const nowIso = new Date().toISOString();
      setAppData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === id
            ? { ...task, isPinnedTop3: !task.isPinnedTop3, updatedAt: nowIso }
            : task,
        ),
      }));
      return { ok: true };
    },
    [appData.tasks],
  );

  const recordFocusCompletion = useCallback((taskId: string | null, minutes: number) => {
    if (minutes <= 0) return;
    const now = new Date();
    const nowIso = now.toISOString();
    const dateKey = getLocalDateKey(now);

    const log: FocusLog = {
      id: createId(),
      taskId,
      date: dateKey,
      minutes,
      completedAt: nowIso,
    };

    setAppData((prev) => ({
      ...prev,
      tasks: taskId
        ? prev.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  focusMinutesSpent: task.focusMinutesSpent + minutes,
                  updatedAt: nowIso,
                }
              : task,
          )
        : prev.tasks,
      focusLogs: [...prev.focusLogs, log],
    }));
  }, []);

  const importBackup = useCallback(
    (payload: BackupPayload, mode: ImportMode): { unpinnedOverflowCount: number } => {
      let overflowCount = 0;
      setAppData((prev) => {
        const applied = applyBackupImport(prev, payload, mode);
        overflowCount = applied.unpinnedOverflowCount;
        return {
          ...applied.data,
          schemaVersion: CURRENT_SCHEMA_VERSION,
        };
      });
      return { unpinnedOverflowCount: overflowCount };
    },
    [],
  );

  const dismissStorageWarning = useCallback(() => {
    setStorageWarning(null);
  }, []);

  const dismissTop3Notice = useCallback(() => {
    setTop3Notice(null);
  }, []);

  return {
    appData,
    tasks: appData.tasks,
    focusLogs: appData.focusLogs,
    activeView,
    setActiveView,
    searchQuery,
    setSearchQuery,
    includeDoneInToday,
    setIncludeDoneInToday,
    undoState,
    storageWarning,
    top3Notice,
    todayKey,
    addTask,
    updateTask,
    toggleTaskStatus,
    deleteTask,
    undoDelete,
    dismissUndo,
    clearDoneTasks,
    togglePinTop3,
    recordFocusCompletion,
    importBackup,
    dismissStorageWarning,
    dismissTop3Notice,
  };
}
