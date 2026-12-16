import { AlertTriangle, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BackupModal } from './components/BackupModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { FocusTimerBanner } from './components/FocusTimerBanner';
import { HeaderBar } from './components/HeaderBar';
import { QuickAddForm } from './components/QuickAddForm';
import { Sidebar } from './components/Sidebar';
import { TaskEditModal } from './components/TaskEditModal';
import { TaskList } from './components/TaskList';
import { TodayFocusPanel } from './components/TodayFocusPanel';
import { UndoToast } from './components/UndoToast';
import { useFocusTimer } from './hooks/useFocusTimer';
import { useTodoStore } from './hooks/useTodoStore';
import { buildBackupFilename, createBackupPayload } from './services/backup';
import type { Task } from './types/todo';
import {
  computeDailyProgress,
  computeWeeklyPulse,
  getSmartViewCounts,
  getTodayTop3Tasks,
  getVisibleTaskList,
} from './utils/taskFilters';

export default function App() {
  const store = useTodoStore();

  const activeTimerTask = useMemo(
    () => store.tasks.find((t) => t.id === null) ?? null,
    // Replaced below after timer initialization; kept clean via lookup.
    [store.tasks],
  );
  void activeTimerTask;

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [clearDoneConfirmOpen, setClearDoneConfirmOpen] = useState(false);
  const [pendingSwitchTaskId, setPendingSwitchTaskId] = useState<string | null>(null);

  const [timerTaskIdSnapshot, setTimerTaskIdSnapshot] = useState<string | null>(null);
  const activeTaskTitle = useMemo(() => {
    if (!timerTaskIdSnapshot) return null;
    return store.tasks.find((t) => t.id === timerTaskIdSnapshot)?.title ?? null;
  }, [store.tasks, timerTaskIdSnapshot]);

  const focusTimer = useFocusTimer({
    activeTaskTitle,
    onFocusComplete: store.recordFocusCompletion,
  });

  if (focusTimer.timer.activeTaskId !== timerTaskIdSnapshot) {
    setTimerTaskIdSnapshot(focusTimer.timer.activeTaskId);
  }

  const counts = useMemo(
    () => getSmartViewCounts(store.tasks, store.todayKey),
    [store.tasks, store.todayKey],
  );

  const pinnedTasks = useMemo(
    () => getTodayTop3Tasks(store.tasks, store.searchQuery),
    [store.tasks, store.searchQuery],
  );

  const visibleTasks = useMemo(
    () =>
      getVisibleTaskList(
        store.tasks,
        store.activeView,
        store.todayKey,
        store.searchQuery,
        store.includeDoneInToday,
      ),
    [
      store.tasks,
      store.activeView,
      store.todayKey,
      store.searchQuery,
      store.includeDoneInToday,
    ],
  );

  const dailyProgress = useMemo(
    () => computeDailyProgress(store.tasks, store.focusLogs, store.todayKey),
    [store.tasks, store.focusLogs, store.todayKey],
  );

  const weeklyStats = useMemo(
    () => computeWeeklyPulse(store.tasks, store.focusLogs, store.todayKey),
    [store.tasks, store.focusLogs, store.todayKey],
  );

  const handleToggleStatus = (id: string) => {
    const target = store.tasks.find((t) => t.id === id);
    store.toggleTaskStatus(id);
    if (target?.status === 'todo') {
      focusTimer.stopIfMatchesTask(id);
    }
  };

  const handleDeleteTask = (id: string) => {
    store.deleteTask(id);
    focusTimer.stopIfMatchesTask(id);
  };

  const handleStartFocus = (taskId: string) => {
    const { status, activeTaskId } = focusTimer.timer;
    if (
      (status === 'running' || status === 'paused') &&
      activeTaskId &&
      activeTaskId !== taskId
    ) {
      setPendingSwitchTaskId(taskId);
      return;
    }
    focusTimer.startFocus(taskId);
  };

  const handleCompleteActiveTask = () => {
    const activeId = focusTimer.timer.activeTaskId;
    if (!activeId) return;
    const target = store.tasks.find((t) => t.id === activeId);
    if (target && target.status === 'todo') {
      store.toggleTaskStatus(activeId);
    }
    focusTimer.resetTimer();
  };

  const handleExportJson = () => {
    const payload = createBackupPayload(store.appData);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildBackupFilename(store.todayKey);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const pendingSwitchTaskTitle = pendingSwitchTaskId
    ? store.tasks.find((t) => t.id === pendingSwitchTaskId)?.title ?? 'công việc mới'
    : '';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderBar
        dailyProgress={dailyProgress}
        onOpenBackup={() => setBackupOpen(true)}
      />

      {store.storageWarning && (
        <div className="mx-auto mt-3 max-w-6xl px-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {store.storageWarning === 'corrupted'
                  ? 'Phát hiện dữ liệu localStorage cũ bị lỗi định dạng. Bản gốc đã được sao lưu an toàn vào khóa dự phòng.'
                  : 'Bộ nhớ trình duyệt đã đầy (QuotaExceededError). Hãy tải xuống bản sao lưu JSON để tránh mất dữ liệu.'}
              </span>
            </div>
            <button
              type="button"
              onClick={store.dismissStorageWarning}
              aria-label="Đóng cảnh báo lưu trữ"
              className="rounded p-1 hover:bg-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 pb-24 md:flex-row md:pb-8">
        <Sidebar
          activeView={store.activeView}
          counts={counts}
          weeklyStats={weeklyStats}
          onSelectView={store.setActiveView}
          onExportJson={handleExportJson}
          onTriggerImport={() => setBackupOpen(true)}
        />

        <main className="min-w-0 flex-1 space-y-5">
          <FocusTimerBanner
            timer={focusTimer.timer}
            activeTaskTitle={activeTaskTitle}
            isMuted={focusTimer.isMuted}
            onPause={focusTimer.pauseTimer}
            onResume={focusTimer.resumeTimer}
            onReset={focusTimer.resetTimer}
            onStartBreak={focusTimer.startBreak}
            onSelectDuration={focusTimer.setFocusDuration}
            onToggleMute={focusTimer.toggleMute}
            onCompleteActiveTask={handleCompleteActiveTask}
          />

          {store.activeView === 'today' && (
            <TodayFocusPanel
              pinnedTasks={pinnedTasks}
              todayKey={store.todayKey}
              activeTimerTaskId={focusTimer.timer.activeTaskId}
              top3Notice={store.top3Notice}
              onDismissNotice={store.dismissTop3Notice}
              onToggleStatus={handleToggleStatus}
              onInlineRename={(id, title) => store.updateTask(id, { title })}
              onOpenEdit={setEditingTask}
              onDelete={handleDeleteTask}
              onTogglePin={store.togglePinTop3}
              onStartFocus={handleStartFocus}
            />
          )}

          <QuickAddForm
            activeView={store.activeView}
            todayKey={store.todayKey}
            onAdd={store.addTask}
          />

          <TaskList
            tasks={visibleTasks}
            activeView={store.activeView}
            todayKey={store.todayKey}
            hasPinnedTodayTasks={pinnedTasks.length > 0}
            searchQuery={store.searchQuery}
            onSearchChange={store.setSearchQuery}
            includeDoneInToday={store.includeDoneInToday}
            onToggleIncludeDone={() =>
              store.setIncludeDoneInToday((prev) => !prev)
            }
            onClearDone={() => setClearDoneConfirmOpen(true)}
            activeTimerTaskId={focusTimer.timer.activeTaskId}
            onToggleStatus={handleToggleStatus}
            onInlineRename={(id, title) => store.updateTask(id, { title })}
            onOpenEdit={setEditingTask}
            onDelete={handleDeleteTask}
            onTogglePin={store.togglePinTop3}
            onStartFocus={handleStartFocus}
          />
        </main>
      </div>

      <UndoToast
        undoState={store.undoState}
        onUndo={store.undoDelete}
        onDismiss={store.dismissUndo}
      />

      {editingTask && (
        <TaskEditModal
          task={editingTask}
          onSave={store.updateTask}
          onClose={() => setEditingTask(null)}
        />
      )}

      <BackupModal
        open={backupOpen}
        tasksCount={store.tasks.length}
        focusLogsCount={store.focusLogs.length}
        onClose={() => setBackupOpen(false)}
        onExport={handleExportJson}
        onConfirmImport={store.importBackup}
      />

      <ConfirmDialog
        open={clearDoneConfirmOpen}
        title="Dọn sạch việc đã xong?"
        message="Toàn bộ công việc ở trạng thái đã hoàn thành sẽ bị xóa vĩnh viễn khỏi danh sách."
        confirmLabel="Xóa tất cả"
        variant="danger"
        onConfirm={() => {
          store.clearDoneTasks();
          setClearDoneConfirmOpen(false);
        }}
        onCancel={() => setClearDoneConfirmOpen(false)}
      />

      <ConfirmDialog
        open={pendingSwitchTaskId !== null}
        title="Chuyển phiên tập trung?"
        message={`Dừng phiên của '${activeTaskTitle ?? 'công việc hiện tại'}' để chuyển sang '${pendingSwitchTaskTitle}'?`}
        confirmLabel="Chuyển phiên"
        variant="primary"
        onConfirm={() => {
          if (pendingSwitchTaskId) {
            focusTimer.startFocus(pendingSwitchTaskId);
          }
          setPendingSwitchTaskId(null);
        }}
        onCancel={() => setPendingSwitchTaskId(null)}
      />
    </div>
  );
}
