import {
  AlertCircle,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  Inbox,
  Sun,
  Upload,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { SmartView, WeeklyDayStat } from '../types/todo';
import { WeeklyPulseChart } from './WeeklyPulseChart';

export interface SidebarProps {
  activeView: SmartView;
  counts: Record<SmartView, number>;
  weeklyStats: WeeklyDayStat[];
  onSelectView: (view: SmartView) => void;
  onExportJson: () => void;
  onTriggerImport: () => void;
}

const VIEW_ITEMS: Array<{
  id: SmartView;
  label: string;
  icon: ReactNode;
  accent?: string;
}> = [
  { id: 'today', label: 'Hôm nay', icon: <Sun className="h-4 w-4" /> },
  {
    id: 'overdue',
    label: 'Quá hạn',
    icon: <AlertCircle className="h-4 w-4" />,
    accent: 'text-rose-600',
  },
  { id: 'upcoming', label: 'Sắp tới', icon: <Calendar className="h-4 w-4" /> },
  { id: 'all', label: 'Tất cả', icon: <Inbox className="h-4 w-4" /> },
  { id: 'done', label: 'Đã xong', icon: <CheckSquare className="h-4 w-4" /> },
];

export function Sidebar({
  activeView,
  counts,
  weeklyStats,
  onSelectView,
  onExportJson,
  onTriggerImport,
}: SidebarProps) {
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  return (
    <aside className="w-full shrink-0 md:w-64">
      {/* Mobile horizontal tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 md:hidden">
        {VIEW_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  isActive ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {counts[item.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mobile collapsible stats & backup */}
      <div className="mb-3 md:hidden">
        <button
          type="button"
          onClick={() => setMobilePanelOpen((prev) => !prev)}
          className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
        >
          <span>Thống kê 7 ngày & Sao lưu</span>
          {mobilePanelOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>
        {mobilePanelOpen && (
          <div className="mt-2 space-y-2">
            <WeeklyPulseChart stats={weeklyStats} />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={onTriggerImport}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import JSON</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Desktop sidebar */}
      <div className="hidden space-y-4 md:block">
        <nav className="space-y-1 rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
          {VIEW_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className={`flex items-center gap-2.5 ${!isActive && item.accent ? item.accent : ''}`}>
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    isActive
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {counts[item.id]}
                </span>
              </button>
            );
          })}
        </nav>

        <WeeklyPulseChart stats={weeklyStats} />

        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Dữ liệu cá nhân
          </p>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={onTriggerImport}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import JSON</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
