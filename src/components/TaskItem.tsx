import { Clock, Pencil, Play, Star, Trash2 } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import type { Priority, Task } from '../types/todo';
import { formatDisplayDate } from '../utils/date';

export interface TaskItemProps {
  task: Task;
  todayKey: string;
  isTimerActiveOnTask: boolean;
  onToggleStatus: (id: string) => void;
  onInlineRename: (id: string, title: string) => { ok: boolean; error?: string };
  onOpenEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onStartFocus: (id: string) => void;
}

const PRIORITY_BADGE: Record<Priority, { label: string; cls: string }> = {
  high: { label: 'Cao', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  medium: { label: 'TB', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  low: { label: 'Thấp', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export function TaskItem({
  task,
  todayKey,
  isTimerActiveOnTask,
  onToggleStatus,
  onInlineRename,
  onOpenEdit,
  onDelete,
  onTogglePin,
  onStartFocus,
}: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const isDone = task.status === 'done';
  const isOverdue = !isDone && task.dueDate !== null && task.dueDate < todayKey;
  const priorityStyle = PRIORITY_BADGE[task.priority];

  const startInlineEdit = () => {
    setDraftTitle(task.title);
    setInlineError(null);
    setIsEditing(true);
  };

  const commitInlineEdit = () => {
    const res = onInlineRename(task.id, draftTitle);
    if (!res.ok) {
      setInlineError(res.error ?? 'Tiêu đề không hợp lệ');
      setDraftTitle(task.title);
      setIsEditing(false);
      return;
    }
    setInlineError(null);
    setIsEditing(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitInlineEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setDraftTitle(task.title);
      setInlineError(null);
      setIsEditing(false);
    }
  };

  return (
    <li
      className={`group rounded-xl border bg-white p-3 shadow-xs transition ${
        isTimerActiveOnTask
          ? 'border-indigo-400 ring-2 ring-indigo-100'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={isDone}
          onChange={() => onToggleStatus(task.id)}
          aria-label={`Đánh dấu hoàn thành ${task.title}`}
          className="mt-1 h-4 w-4 cursor-pointer rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />

        <div className="min-w-0 flex-1">
          {isEditing ? (
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={commitInlineEdit}
              autoFocus
              className="w-full rounded-md border border-indigo-400 px-2 py-0.5 text-sm text-slate-900 focus:outline-none"
            />
          ) : (
            <p
              onDoubleClick={startInlineEdit}
              title="Nhấp đúp để sửa nhanh"
              className={`cursor-text text-sm font-medium break-words ${
                isDone ? 'text-slate-400 line-through' : 'text-slate-900'
              }`}
            >
              {task.title}
            </p>
          )}

          {inlineError && (
            <p className="mt-1 text-xs text-rose-600">{inlineError}</p>
          )}

          {task.note && (
            <p className="mt-1 line-clamp-2 text-xs text-slate-500">{task.note}</p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${priorityStyle.cls}`}
            >
              {priorityStyle.label}
            </span>

            {task.dueDate && (
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                  isOverdue
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {formatDisplayDate(task.dueDate, todayKey)}
              </span>
            )}

            {task.focusMinutesSpent > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
                <Clock className="h-3 w-3" />
                {task.focusMinutesSpent}p
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {!isDone && (
            <button
              type="button"
              onClick={() => onStartFocus(task.id)}
              aria-label="Bắt đầu tập trung"
              title="Bắt đầu tập trung"
              className={`rounded-lg p-1.5 transition ${
                isTimerActiveOnTask
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:bg-indigo-50 hover:text-indigo-600'
              }`}
            >
              <Play className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onTogglePin(task.id)}
            aria-label={task.isPinnedTop3 ? 'Gỡ khỏi Top 3' : 'Ghim Top 3'}
            title={task.isPinnedTop3 ? 'Gỡ khỏi Top 3' : 'Ghim Top 3'}
            className={`rounded-lg p-1.5 transition ${
              task.isPinnedTop3
                ? 'text-amber-500 hover:bg-amber-50'
                : 'text-slate-400 hover:bg-amber-50 hover:text-amber-500'
            }`}
          >
            <Star className={`h-4 w-4 ${task.isPinnedTop3 ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onOpenEdit(task)}
            aria-label="Sửa công việc"
            title="Sửa công việc"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <Pencil className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label="Xóa công việc"
            title="Xóa công việc"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </li>
  );
}
