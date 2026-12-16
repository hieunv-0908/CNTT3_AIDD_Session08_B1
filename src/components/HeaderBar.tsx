import { CheckCircle2, Download } from 'lucide-react';
import type { DailyProgress } from '../types/todo';

export interface HeaderBarProps {
  dailyProgress: DailyProgress;
  onOpenBackup: () => void;
}

export function HeaderBar({ dailyProgress, onOpenBackup }: HeaderBarProps) {
  const { completedToday, totalToday, percent, focusMinutesToday } = dailyProgress;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Focus Todo
            </h1>
            <p className="text-xs text-slate-500">
              Hôm nay: {completedToday}/{totalToday} việc ({percent}%) • {focusMinutesToday}p tập trung
            </p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-end gap-3 sm:max-w-xs">
          <div className="hidden flex-1 sm:block" aria-label="Tiến độ hôm nay">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-[0.99]"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Sao lưu JSON</span>
          </button>
        </div>
      </div>
    </header>
  );
}
