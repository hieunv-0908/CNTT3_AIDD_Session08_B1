import { Search, Trash2, X } from 'lucide-react';
import type { SmartView, Task } from '../types/todo';
import { TaskItem } from './TaskItem';

export interface TaskListProps {
  tasks: Task[];
  activeView: SmartView;
  todayKey: string;
  hasPinnedTodayTasks: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  includeDoneInToday: boolean;
  onToggleIncludeDone: () => void;
  onClearDone: () => void;
  activeTimerTaskId: string | null;
  onToggleStatus: (id: string) => void;
  onInlineRename: (id: string, title: string) => { ok: boolean; error?: string };
  onOpenEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onStartFocus: (id: string) => void;
}

const VIEW_TITLES: Record<SmartView, string> = {
  today: 'Danh sách hôm nay',
  overdue: 'Việc quá hạn',
  upcoming: 'Việc sắp tới',
  all: 'Tất cả việc cần làm',
  done: 'Đã hoàn thành',
};

export function TaskList({
  tasks,
  activeView,
  todayKey,
  hasPinnedTodayTasks,
  searchQuery,
  onSearchChange,
  includeDoneInToday,
  onToggleIncludeDone,
  onClearDone,
  activeTimerTaskId,
  onToggleStatus,
  onInlineRename,
  onOpenEdit,
  onDelete,
  onTogglePin,
  onStartFocus,
}: TaskListProps) {
  const getEmptyMessage = () => {
    if (searchQuery.trim()) {
      return 'Không tìm thấy công việc phù hợp với từ khóa.';
    }
    if (activeView === 'today' && hasPinnedTodayTasks) {
      return 'Tất cả việc hôm nay đã được đưa vào vùng Tập trung ở trên.';
    }
    if (activeView === 'overdue') {
      return 'Tuyệt vời! Bạn không có công việc nào bị quá hạn.';
    }
    if (activeView === 'done') {
      return 'Chưa có công việc nào được hoàn thành.';
    }
    return 'Danh sách đang trống. Thêm công việc mới ở trên để bắt đầu!';
  };

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-800">{VIEW_TITLES[activeView]}</h2>

        <div className="flex flex-wrap items-center gap-2">
          {activeView === 'today' && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={includeDoneInToday}
                onChange={onToggleIncludeDone}
                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
              />
              <span>Hiện việc đã xong</span>
            </label>
          )}

          {activeView === 'done' && tasks.length > 0 && (
            <button
              type="button"
              onClick={onClearDone}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Dọn sạch việc đã xong</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm theo tiêu đề hoặc ghi chú..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Xóa tìm kiếm"
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
          {getEmptyMessage()}
        </div>
      ) : (
        <ul className="space-y-2">
          {tasks.map((task) => (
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
      )}
    </section>
  );
}
