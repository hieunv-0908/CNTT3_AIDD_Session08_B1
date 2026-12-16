import { Check, Coffee, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { FocusDurationMinutes, TimerState } from '../types/todo';
import { formatDurationClock } from '../utils/date';

export interface FocusTimerBannerProps {
  timer: TimerState;
  activeTaskTitle: string | null;
  isMuted: boolean;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onStartBreak: () => void;
  onSelectDuration: (minutes: FocusDurationMinutes) => void;
  onToggleMute: () => void;
  onCompleteActiveTask: () => void;
}

const DURATIONS: FocusDurationMinutes[] = [15, 25, 45];

export function FocusTimerBanner({
  timer,
  activeTaskTitle,
  isMuted,
  onPause,
  onResume,
  onReset,
  onStartBreak,
  onSelectDuration,
  onToggleMute,
  onCompleteActiveTask,
}: FocusTimerBannerProps) {
  const isIdle = timer.status === 'idle';
  const isRunning = timer.status === 'running';
  const isPaused = timer.status === 'paused';
  const isCompleted = timer.status === 'completed';

  const clockText = formatDurationClock(timer.remainingMs);
  const modeLabel =
    timer.mode === 'break'
      ? 'Nghỉ ngắn 5 phút'
      : activeTaskTitle
        ? `Đang tập trung: ${activeTaskTitle}`
        : 'Phiên tập trung tự do';

  return (
    <section
      aria-label="Focus Timer"
      className={
        isIdle
          ? 'rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs'
          : 'fixed inset-x-0 bottom-0 z-30 border-t border-indigo-200 bg-indigo-950 px-4 py-3 text-white shadow-lg md:static md:rounded-xl md:border md:shadow-xs'
      }
    >
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`font-mono text-2xl font-bold tracking-tight ${
              isIdle ? 'text-slate-900' : 'text-white'
            }`}
          >
            {clockText}
          </span>
          <div>
            <p
              className={`text-xs font-semibold ${
                isIdle ? 'text-slate-700' : 'text-indigo-100'
              }`}
            >
              {isIdle
                ? 'Bộ đếm Focus Timer'
                : isCompleted
                  ? timer.mode === 'break'
                    ? 'Hết giờ nghỉ! Sẵn sàng phiên mới.'
                    : 'Hoàn thành phiên tập trung!'
                  : modeLabel}
            </p>
            <p className={`text-[11px] ${isIdle ? 'text-slate-500' : 'text-indigo-300'}`}>
              {isIdle
                ? 'Chọn thời lượng rồi bấm ▶ trên một việc để bắt đầu'
                : isPaused
                  ? 'Đang tạm dừng'
                  : isRunning
                    ? 'Đang đếm ngược'
                    : 'Chọn bước tiếp theo'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isIdle && (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {DURATIONS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => onSelectDuration(minutes)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    timer.focusDurationMinutes === minutes
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {minutes}p
                </button>
              ))}
            </div>
          )}

          {isRunning && (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25"
            >
              <Pause className="h-3.5 w-3.5" />
              <span>Tạm dừng</span>
            </button>
          )}

          {isPaused && (
            <button
              type="button"
              onClick={onResume}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-600"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Tiếp tục</span>
            </button>
          )}

          {!isIdle && timer.mode === 'focus' && timer.activeTaskId && (
            <button
              type="button"
              onClick={onCompleteActiveTask}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Hoàn thành việc này</span>
            </button>
          )}

          {isCompleted && timer.mode === 'focus' && (
            <button
              type="button"
              onClick={onStartBreak}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-600"
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>Nghỉ 5p</span>
            </button>
          )}

          {!isIdle && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-indigo-100 hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Đặt lại</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Bật âm báo' : 'Tắt âm báo'}
            title={isMuted ? 'Bật âm báo' : 'Tắt âm báo'}
            className={`rounded-lg p-1.5 transition ${
              isIdle
                ? 'text-slate-500 hover:bg-slate-100'
                : 'text-indigo-200 hover:bg-white/15'
            }`}
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </section>
  );
}
