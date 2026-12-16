# Nhật ký bản 0.1

Link chạy:
Dịch vụ dùng:
Commit gắn tag v0.1:

## Từng task trong plan

| Task | Lời giao (tóm tắt) | Bạn kiểm bằng cách | Kết quả | Chỗ agent làm lệch |
|---|---|---|---|---|
| Task 1: Project Scaffold, Tooling & Domain Types | Khởi tạo React + TS + Vite + Tailwind + Vitest và `src/types/todo.ts` (commit `94f252b`) | `npx.cmd vitest run src/types/todo.test.ts` & `npx.cmd tsc --noEmit` | Đạt (2/2 tests pass) | Không |
| Task 2: Local Date Utilities & Web Audio Sound | Tiện ích ngày địa phương `YYYY-MM-DD` & âm báo Web Audio (`date.ts`, `sound.ts`) | `npx.cmd vitest run src/utils/date.test.ts` & `npx.cmd tsc --noEmit` | Đạt (4/4 tests pass) | Không |
| Task 3: Pure Task Filtering, Sorting, Top 3 Guards & Statistics | Lọc 5 Smart Views, tìm kiếm, sắp xếp, Top 3 guards & thống kê (`taskFilters.ts`) | `npx.cmd vitest run src/utils/taskFilters.test.ts` & `npx.cmd tsc --noEmit` | Đạt (4/4 tests pass) | Không |
| Task 4: LocalStorage Persistence & JSON Backup Service | Lưu trữ `localStorage` & Export/Import JSON (`storage.ts`, `backup.ts`) | `npx.cmd vitest run src/services/storage.test.ts src/services/backup.test.ts` & `npx.cmd tsc --noEmit` | Đạt (5/5 tests pass) | Không |
| Task 5: Core Todo Store Hook (`useTodoStore`) | Hook quản lý CRUD, Undo 5s, Top 3 guards & rollover qua ngày mới | `npx.cmd vitest run src/hooks/useTodoStore.test.ts` & `npx.cmd tsc --noEmit` | Đạt (4/4 tests pass) | Không |
| Task 6: Timestamp-Based Focus Timer Hook (`useFocusTimer`) | Bộ đếm Pomodoro theo `targetEndTimeMs`, khôi phục sau F5 & `document.title` | `npx.cmd vitest run src/hooks/useFocusTimer.test.ts` & `npx.cmd tsc --noEmit` | Đạt (3/3 tests pass) | Không |
| Task 7: Layout Shell, Header, Sidebar & Weekly Pulse Chart | Giao diện Header tiến độ, Sidebar 5 Smart Views & Biểu đồ 7 ngày | `npx.cmd vitest run src/components/Sidebar.test.tsx` & `npx.cmd tsc --noEmit` | Đạt (1/1 test pass) | Không |
| Task 8: Focus Timer Banner, Today Top 3 Panel & Task CRUD UI | FocusTimerBanner, TodayFocusPanel, QuickAddForm, TaskList, TaskItem, TaskEditModal | `npx.cmd vitest run src/components/TaskFlow.test.tsx` & `npx.cmd tsc --noEmit` | Đạt (3/3 tests pass) | Không |
| Task 9: Modals, Undo Toast & Full App Integration | ConfirmDialog, UndoToast, BackupModal, `App.tsx`, `main.tsx` & test tích hợp | `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, `npm.cmd run build` | Đạt (27/27 tests pass) | Không |

## Tiêu chí nghiệm thu của spec

| Tiêu chí | Ở máy | Trên mạng |
|---|---|---|
| | | |

## Cách quay lại bản trước

## Giới hạn người dùng thử cần biết
