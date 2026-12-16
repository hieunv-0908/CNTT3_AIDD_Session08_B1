import { Download, Upload, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import type { BackupPayload, ImportMode } from '../types/todo';
import { validateAndParseBackup } from '../services/backup';

export interface BackupModalProps {
  open: boolean;
  tasksCount: number;
  focusLogsCount: number;
  onClose: () => void;
  onExport: () => void;
  onConfirmImport: (
    payload: BackupPayload,
    mode: ImportMode,
  ) => { unpinnedOverflowCount: number };
}

export function BackupModal({
  open,
  tasksCount,
  focusLogsCount,
  onClose,
  onExport,
  onConfirmImport,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [parsedPayload, setParsedPayload] = useState<BackupPayload | null>(null);
  const [selectedFilename, setSelectedFilename] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('replace');
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setStatusMessage(null);
    setSelectedFilename(file.name);

    try {
      const text = await file.text();
      const result = validateAndParseBackup(text, file.size);
      if (!result.ok) {
        setParsedPayload(null);
        setError(result.error);
        return;
      }
      setParsedPayload(result.payload);
    } catch {
      setParsedPayload(null);
      setError('Không thể đọc nội dung tệp.');
    }
  };

  const handleImport = () => {
    if (!parsedPayload) return;
    const { unpinnedOverflowCount } = onConfirmImport(parsedPayload, importMode);
    const overflowNote =
      unpinnedOverflowCount > 0
        ? ` (Đã tự động gỡ ghim ${unpinnedOverflowCount} việc vượt quá Top 3).`
        : '';
    setStatusMessage(`Đã khôi phục dữ liệu thành công.${overflowNote}`);
    setParsedPayload(null);
    setSelectedFilename(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sao lưu & Khôi phục JSON"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Sao lưu & Khôi phục JSON</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-800">Dữ liệu hiện tại</p>
            <p className="mt-1 text-xs text-slate-600">
              {tasksCount} công việc • {focusLogsCount} phiên tập trung
            </p>
            <button
              type="button"
              onClick={onExport}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải xuống bản sao lưu (.json)</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5">
            <p className="text-xs font-semibold text-slate-800">Khôi phục từ tệp JSON</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Hỗ trợ tệp .json tối đa 5MB.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="mt-2.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
            />

            {selectedFilename && parsedPayload && (
              <div className="mt-3 space-y-2.5 rounded-lg bg-indigo-50/70 p-3 text-xs text-slate-700">
                <p className="font-medium text-indigo-900">
                  Tệp hợp lệ: {parsedPayload.tasks.length} công việc,{' '}
                  {parsedPayload.focusLogs.length} phiên tập trung
                </p>

                <div className="space-y-1.5">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="importMode"
                      value="replace"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    <span>Ghi đè toàn bộ dữ liệu hiện tại</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="importMode"
                      value="merge"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                    />
                    <span>Hợp nhất (Merge) — giữ việc cũ, thêm việc mới</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleImport}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Xác nhận khôi phục</span>
                </button>
              </div>
            )}

            {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
            {statusMessage && (
              <p className="mt-2 text-xs font-medium text-emerald-700">{statusMessage}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
