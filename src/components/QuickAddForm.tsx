import { Plus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { MAX_NOTE_LENGTH, MAX_TITLE_LENGTH, type Priority, type SmartView } from '../types/todo';
import { addDaysLocal } from '../utils/date';

export interface QuickAddFormProps {
  activeView: SmartView;
  todayKey: string;
  onAdd: (input: {
    title: string;
    note?: string;
    priority?: Priority;
    dueDate?: string | null;
  }) => { ok: boolean; error?: string };
}

type DuePreset = 'today' | 'tomorrow' | 'none' | 'custom';

export function QuickAddForm({ activeView, todayKey, onAdd }: QuickAddFormProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [duePreset, setDuePreset] = useState<DuePreset>(
    activeView === 'today' ? 'today' : 'none',
  );
  const [customDate, setCustomDate] = useState(todayKey);
  const [note, setNote] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDuePreset(activeView === 'today' ? 'today' : 'none');
  }, [activeView]);

  const resolveDueDate = (): string | null => {
    switch (duePreset) {
      case 'today':
        return todayKey;
      case 'tomorrow':
        return addDaysLocal(todayKey, 1);
      case 'custom':
        return customDate || null;
      case 'none':
        return null;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAdd({
      title,
      priority,
      dueDate: resolveDueDate(),
      note: note.trim() ? note : '',
    });

    if (!res.ok) {
      setError(res.error ?? 'Không thể thêm công việc.');
      return;
    }

    setTitle('');
    setNote('');
    setPriority('medium');
    setError(null);
    setShowDetails(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
    >
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Thêm công việc mới... (Enter để lưu)"
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm</span>
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-1.5">
          {activeView === 'today' && (
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700">
              Mặc định gắn hạn Hôm nay
            </span>
          )}

          <select
            aria-label="Hạn công việc"
            value={duePreset}
            onChange={(e) => setDuePreset(e.target.value as DuePreset)}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            <option value="today">Hôm nay</option>
            <option value="tomorrow">Ngày mai</option>
            <option value="none">Không hạn</option>
            <option value="custom">Chọn ngày...</option>
          </select>

          {duePreset === 'custom' && (
            <input
              type="date"
              aria-label="Ngày hạn tùy chỉnh"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
            />
          )}

          <select
            aria-label="Mức độ ưu tiên"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            <option value="high">Ưu tiên: Cao</option>
            <option value="medium">Ưu tiên: TB</option>
            <option value="low">Ưu tiên: Thấp</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          {showDetails ? 'Ẩn ghi chú' : '+ Ghi chú'}
        </button>
      </div>

      {showDetails && (
        <div className="mt-2">
          <textarea
            rows={2}
            maxLength={MAX_NOTE_LENGTH}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú thêm (tối đa 500 ký tự)..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      )}

      {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
    </form>
  );
}
