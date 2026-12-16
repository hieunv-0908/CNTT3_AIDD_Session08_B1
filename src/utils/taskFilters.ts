import {
  MAX_TOP3_PINNED,
  type DailyProgress,
  type FocusLog,
  type Priority,
  type SmartView,
  type Task,
  type WeeklyDayStat,
} from '../types/todo';
import { getLast7LocalDateKeys, localDateFromIso } from './date';

const PRIORITY_WEIGHT: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function isTodayScopeTodo(task: Task, todayKey: string): boolean {
  if (task.status !== 'todo') return false;
  if (task.isPinnedTop3) return true;
  return task.dueDate !== null && task.dueDate <= todayKey;
}

function isDoneToday(task: Task, todayKey: string): boolean {
  if (task.status !== 'done') return false;
  return task.dueDate === todayKey || localDateFromIso(task.completedAt) === todayKey;
}

export function filterTasksByView(
  tasks: Task[],
  view: SmartView,
  todayKey: string,
  options?: { includeDoneInToday?: boolean },
): Task[] {
  const includeDoneInToday = options?.includeDoneInToday ?? false;

  switch (view) {
    case 'today':
      return tasks.filter(
        (task) => isTodayScopeTodo(task, todayKey) || (includeDoneInToday && isDoneToday(task, todayKey)),
      );
    case 'overdue':
      return tasks.filter(
        (task) => task.status === 'todo' && task.dueDate !== null && task.dueDate < todayKey,
      );
    case 'upcoming':
      return tasks.filter(
        (task) => task.status === 'todo' && task.dueDate !== null && task.dueDate > todayKey,
      );
    case 'all':
      return tasks.filter((task) => task.status === 'todo');
    case 'done':
      return tasks.filter((task) => task.status === 'done');
  }
}

export function filterTasksBySearch(tasks: Task[], query: string): Task[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return tasks;

  return tasks.filter(
    (task) =>
      task.title.toLowerCase().includes(normalized) ||
      task.note.toLowerCase().includes(normalized),
  );
}

export function sortTasks(tasks: Task[], view: SmartView): Task[] {
  const copy = [...tasks];

  if (view === 'done') {
    return copy.sort((a, b) => {
      const aTime = a.completedAt ?? a.updatedAt;
      const bTime = b.completedAt ?? b.updatedAt;
      return bTime.localeCompare(aTime);
    });
  }

  return copy.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'todo' ? -1 : 1;
    }

    if (a.dueDate !== b.dueDate) {
      if (a.dueDate === null) return 1;
      if (b.dueDate === null) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }

    const priorityDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    if (priorityDiff !== 0) return priorityDiff;

    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function getSmartViewCounts(tasks: Task[], todayKey: string): Record<SmartView, number> {
  return {
    today: filterTasksByView(tasks, 'today', todayKey).length,
    overdue: filterTasksByView(tasks, 'overdue', todayKey).length,
    upcoming: filterTasksByView(tasks, 'upcoming', todayKey).length,
    all: filterTasksByView(tasks, 'all', todayKey).length,
    done: filterTasksByView(tasks, 'done', todayKey).length,
  };
}

export function getTodayTop3Tasks(tasks: Task[], query = ''): Task[] {
  const pinned = tasks.filter((task) => task.isPinnedTop3);
  const searched = filterTasksBySearch(pinned, query);
  return searched.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'todo' ? -1 : 1;
    }
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function getVisibleTaskList(
  tasks: Task[],
  view: SmartView,
  todayKey: string,
  query: string,
  includeDoneInToday: boolean,
): Task[] {
  let filtered = filterTasksByView(tasks, view, todayKey, { includeDoneInToday });
  if (view === 'today') {
    filtered = filtered.filter((task) => !task.isPinnedTop3);
  }
  const searched = filterTasksBySearch(filtered, query);
  return sortTasks(searched, view);
}

export function canPinTaskToTop3(
  tasks: Task[],
  taskId: string,
): { allowed: boolean; reason?: string } {
  const target = tasks.find((task) => task.id === taskId);
  if (target?.isPinnedTop3) {
    return { allowed: true };
  }

  const pinnedCount = tasks.filter((task) => task.isPinnedTop3).length;
  if (pinnedCount >= MAX_TOP3_PINNED) {
    return {
      allowed: false,
      reason: `Tối đa ${MAX_TOP3_PINNED} việc trong Tập trung hôm nay. Hãy gỡ bớt 1 việc trước khi ghim thêm.`,
    };
  }

  return { allowed: true };
}

export function computeDailyProgress(
  tasks: Task[],
  focusLogs: FocusLog[],
  todayKey: string,
): DailyProgress {
  const todayCohort = tasks.filter(
    (task) => isTodayScopeTodo(task, todayKey) || isDoneToday(task, todayKey),
  );
  const totalToday = todayCohort.length;
  const completedToday = todayCohort.filter((task) => task.status === 'done').length;
  const percent = totalToday === 0 ? 0 : Math.round((completedToday / totalToday) * 100);
  const focusMinutesToday = focusLogs
    .filter((log) => log.date === todayKey)
    .reduce((sum, log) => sum + log.minutes, 0);

  return {
    completedToday,
    totalToday,
    percent,
    focusMinutesToday,
  };
}

export function computeWeeklyPulse(
  tasks: Task[],
  focusLogs: FocusLog[],
  todayKey: string,
): WeeklyDayStat[] {
  const dateKeys = getLast7LocalDateKeys(todayKey);

  return dateKeys.map((dateKey) => {
    const [, month, day] = dateKey.split('-');
    const label = dateKey === todayKey ? 'Hôm nay' : `${day}/${month}`;
    const completedCount = tasks.filter(
      (task) => task.status === 'done' && localDateFromIso(task.completedAt) === dateKey,
    ).length;
    const focusMinutes = focusLogs
      .filter((log) => log.date === dateKey)
      .reduce((sum, log) => sum + log.minutes, 0);

    return {
      dateKey,
      label,
      completedCount,
      focusMinutes,
    };
  });
}
