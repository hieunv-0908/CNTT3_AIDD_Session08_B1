import { Flame } from 'lucide-react';
import type { WeeklyDayStat } from '../types/todo';

export interface WeeklyPulseChartProps {
  stats: WeeklyDayStat[];
}

export function WeeklyPulseChart({ stats }: WeeklyDayStat[] extends never ? never : WeeklyPulseChartProps) {
  const hasAnyActivity = stats.some((s) => s.completedCount > 0 || s.focusMinutes > 0);
  const maxScore = Math.max(
    1,
    ...stats.map((s) => s.completedCount * 2 + Math.ceil(s.focusMinutes / 15)),
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Flame className="h-4 w-4 text-amber-500" />
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            Nhịp độ 7 ngày
          </h2>
        </div>
      </div>

      {!hasAnyActivity ? (
        <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
          Hoàn thành việc đầu tiên để bắt đầu chuỗi nhịp độ 7 ngày của bạn.
        </p>
      ) : (
        <div className="grid grid-cols-7 items-end gap-1.5 pt-2">
          {stats.map((day) => {
            const score = day.completedCount * 2 + Math.ceil(day.focusMinutes / 15);
            const heightPct = score === 0 ? 8 : Math.max(16, Math.round((score / maxScore) * 100));
            const tooltip = `Ngày ${day.dateKey.slice(8, 10)}/${day.dateKey.slice(5, 7)}: ${day.completedCount} việc xong • ${day.focusMinutes} phút tập trung`;

            return (
              <div key={day.dateKey} className="flex flex-col items-center gap-1" title={tooltip}>
                <div className="flex h-20 w-full items-end justify-center">
                  <div
                    className={`w-full max-w-[20px] rounded-t-md transition-all ${
                      score > 0 ? 'bg-indigo-500' : 'bg-slate-200'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-slate-500">
                  {day.label === 'Hôm nay' ? 'Nay' : day.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
