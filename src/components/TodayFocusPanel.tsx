import { Sparkles, X } from 'lucide-react';
import { MAX_TOP3_PINNED, type Task } from '../types/todo';
import { TaskItem } from './TaskItem';

export interface TodayFocusPanelProps {
  pinnedTasks: Task[];
  todayKey: string;
  activeTimerTaskId: string | null;
  top3Notice: string | null;
  onDismissNotice?: () => void;
  onToggleStatus: (id: string) => void;
  onInlineRename: (id: string, title: string) => { ok: boolean; error?: string };
  onOpenEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onStartFocus: (id: string) => void;
}

export function TodayFocusPanel({
  pinnedTasks,
  todayKey,
  activeTimerTaskId,
  top3Notice,
  onDismissNotice,
  onToggleStatus,
  onInlineRename,
  onOpenEdit,
  onDelete,
  onTogglePin,
  onStartFocus,
}: TodayFocusPanelProps) {
  const emptySlots = Math.max(0, MAX_TOP3_PINNED - pinnedTasks.length);

  return (
    <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-white p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">
            Tập trung hôm nay (Top {MAX_TOP3_PINNED})
          </h2>
        </div>
        <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          {pinnedTasks.length}/{MAX_TOP3_PINNED}
        </span>
      </div>

      {top3Notice && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <span>{top3Notice}</span>
          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Đóng thông báo"
              className="rounded p-0.5 hover:bg-amber-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <ul className="space-y-2">
        {pinnedTasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            todayKey={todayKey}
            isTimerActiveOnTask={activeTimerTaskId === task.id}
            onToggleStatus={onToggleStatus}
            onInlineRename={onInlineRename}
            onOpenEdit={onOpenEdit}
            onDelete={onDelete}
            onTogglePin={onTogglePin}
            onStartFocus={onStartFocus}
          />
        ))}
      </ul>

      {emptySlots > 0 && (
        <p className="mt-2.5 rounded-xl border border-dashed border-indigo-200 bg-white/60 px-3 py-2.5 text-center text-xs text-slate-500">
          Còn {emptySlots} vị trí trống — bấm biểu tượng ★ trên công việc để ghim vào Top 3 hôm nay.
        </p>
      )}
    </section>
  );
}
