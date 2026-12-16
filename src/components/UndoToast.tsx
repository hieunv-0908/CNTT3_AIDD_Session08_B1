import { RotateCcw, X } from 'lucide-react';
import type { UndoPayload } from '../types/todo';

export interface UndoToastProps {
  undoState: UndoPayload | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ undoState, onUndo, onDismiss }: UndoToastProps) {
  if (!undoState) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 z-40 flex max-w-sm items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-xs text-white shadow-lg md:bottom-6"
    >
      <span className="min-w-0 flex-1 truncate">
        Đã xóa &ldquo;{undoState.task.title}&rdquo;
      </span>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-500 px-2.5 py-1 font-semibold text-white hover:bg-indigo-400"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Hoàn tác</span>
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Đóng thông báo"
        className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
