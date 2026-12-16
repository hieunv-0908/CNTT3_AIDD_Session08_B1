# Personal Focus Todo List Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng ứng dụng web Todo List cá nhân chạy hoàn toàn trên trình duyệt với đầy đủ CRUD (Thêm, Sửa, Xóa, Undo 5 giây) cùng 2 tính năng nổi bật: vùng Tập trung hôm nay (Top 3 + Focus Timer Pomodoro) và Bộ lọc thông minh (Smart Views + Tiến độ ngày & Nhịp độ 7 ngày).

**Architecture:** Ứng dụng SPA React + TypeScript + Vite tách làm 3 lớp rõ ràng: pure domain utilities (`date.ts`, `taskFilters.ts`), lớp dịch vụ lưu trữ & sao lưu (`storage.ts`, `backup.ts` trên `localStorage` tách riêng key dữ liệu và key timer), và lớp React hooks + UI components (`useTodoStore`, `useFocusTimer`, `App.tsx`). `FocusTimerBanner` được đặt ở cấp `App.tsx` để chạy xuyên suốt khi đổi tab, còn `TodayFocusPanel` chỉ render ở tab `today` và loại trừ task đã ghim khỏi `TaskList` bên dưới trên tab này để tránh hiển thị trùng lặp.

**Tech Stack:** React 18+, TypeScript (`strict: true`), Vite, Tailwind CSS, `lucide-react`, Vitest, `@testing-library/react`, `@testing-library/user-event`, `jsdom`.

**Spec:** `docs/superpowers/specs/2026-12-15-todolist-design.md` (Master Overview) cùng 5 spec chức năng con:
- `docs/superpowers/specs/2026-12-15-spec-01-task-crud.md` (CRUD, tìm kiếm, sắp xếp & Undo)
- `docs/superpowers/specs/2026-12-15-spec-02-today-top3.md` (Vùng Tập trung hôm nay Top 3)
- `docs/superpowers/specs/2026-12-15-spec-03-focus-timer.md` (Bộ đếm Focus Timer Pomodoro)
- `docs/superpowers/specs/2026-12-15-spec-04-smart-views-and-stats.md` (Smart Views, Daily Progress & Nhịp độ 7 ngày)
- `docs/superpowers/specs/2026-12-15-spec-05-storage-and-backup.md` (LocalStorage & Export/Import JSON)

## Global Constraints

- Chạy thuần Client-Side (SPA), không backend/API, không đăng nhập.
- Lưu trữ `localStorage` tách 2 key: `todolist_app_v1` (cho `AppStorageData`, `schemaVersion: 1`) và `todolist_timer_v1` (cho `TimerState`); backup chuỗi lỗi vào `todolist_app_v1_corrupted_backup`.
- Mọi phép tính/so sánh ngày phải dùng ngày địa phương `YYYY-MM-DD`, tuyệt đối không dùng `new Date().toISOString().slice(0, 10)`.
- Ràng buộc dữ liệu Task: `title` bắt buộc `1–160` ký tự sau `trim()`, `note` tối đa `500` ký tự, `priority` thuộc `'high' | 'medium' | 'low'` (mặc định `'medium'`), `status` thuộc `'todo' | 'done'`.
- Giới hạn cứng `isPinnedTop3 === true` tối đa `3` task trong toàn hệ thống; qua ngày mới chỉ tự động gỡ ghim các task Top 3 đã `done`.
- Focus Timer: đơn nhiệm tối đa 1 phiên tại một thời điểm, mức tập trung `15 | 25 | 45` phút (mặc định `25`), nghỉ `5` phút; đếm theo `targetEndTimeMs = Date.now() + remainingMs`; âm báo dùng Web Audio API.
- Xóa đơn lẻ không hỏi confirm mà hiển thị Undo Toast trong `5000ms`; xóa hàng loạt (`Dọn sạch việc đã xong`) và Import JSON ghi đè bắt buộc có Confirm Dialog.
- Export file tên `focus-todo-backup-YYYY-MM-DD.json`; Import JSON giới hạn dung lượng tối đa `5MB`.

## Review Focus

- **Lệch ngày tại ranh giới nửa đêm UTC+7 (`00:05` và `23:55`):** `getLocalDateKey` và `localDateFromIso` phải trả về ngày theo múi giờ địa phương, không để việc hoàn thành lúc 00:05 sáng bị tính sang hôm qua -> kiểm chứng trong Task 2 (`src/utils/date.test.ts`).
- **Sửa tiêu đề rỗng hoặc vượt quá giới hạn ký tự:** Sửa inline hoặc qua modal với chuỗi chỉ có khoảng trắng phải bị từ chối/giữ nguyên tiêu đề cũ và hiện lỗi nhẹ; `note > 500` ký tự không được vượt quá giới hạn -> kiểm chứng trong Task 5 (`src/hooks/useTodoStore.test.ts`) và Task 8 (`src/components/TaskFlow.test.tsx`).
- **Dữ liệu `localStorage` hỏng hoặc đầy (`QuotaExceededError`):** Chuỗi JSON hỏng phải được sao lưu vào `todolist_app_v1_corrupted_backup` (không ghi đè mất dấu vết) và bật cảnh báo; lỗi `QuotaExceededError` phải giữ nguyên state trên RAM và hiện cảnh báo nhắc sao lưu -> kiểm chứng trong Task 4 (`src/services/storage.test.ts`).
- **Timer hết hạn trong lúc đóng/F5 trình duyệt & khi task đang chạy bị xóa/hoàn thành:** Tải lại trang khi `status === 'running'` và `targetEndTimeMs <= Date.now()` phải chốt phiên tập trung ngay; xóa hoặc đánh dấu xong task đang gắn timer phải đưa timer về `idle` -> kiểm chứng trong Task 6 (`src/hooks/useFocusTimer.test.ts`).
- **Import JSON thiếu `focusLogs`, vượt 3 task Top 3, hoặc sai định dạng / > 5MB:** File sai/quá 5MB phải bị chặn trước khi sửa state; thiếu `focusLogs` mặc định `[]`; >3 task `isPinnedTop3: true` tự cắt giữ 3 task đầu; chế độ Merge chống trùng cả `tasks` và `focusLogs` theo `id` -> kiểm chứng trong Task 4 (`src/services/backup.test.ts`).

---

### Task 1: Project Scaffold, Tooling & Domain Types

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/index.css`
- Create: `src/test/setup.ts`
- Create: `src/types/todo.ts`
- Test: `src/types/todo.test.ts`

**Interfaces:**
- Consumes: Không (task khởi tạo nền tảng).
- Produces:
  - Types: `Priority`, `TaskStatus`, `SmartView`, `Task`, `FocusLog`, `TimerMode`, `TimerRunStatus`, `FocusDurationMinutes`, `TimerState`, `AppStorageData`, `DailyProgress`, `WeeklyDayStat`, `UndoPayload`, `ImportMode`, `BackupPayload`, `StorageResult<T>`
  - Constants trong `src/types/todo.ts`: `APP_STORAGE_KEY`, `TIMER_STORAGE_KEY`, `CORRUPTED_BACKUP_KEY`, `CURRENT_SCHEMA_VERSION`, `MAX_TOP3_PINNED`, `MAX_TITLE_LENGTH`, `MAX_NOTE_LENGTH`, `MAX_BACKUP_FILE_BYTES`, `UNDO_TIMEOUT_MS`

- [ ] **Step 1: Khởi tạo cấu hình dự án Vite + React + TypeScript + Tailwind + Vitest**

Tạo `package.json` với `react`, `react-dom`, `lucide-react` và devDependencies `typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`, `@types/react`, `@types/react-dom`.
Tạo `tsconfig.json` với `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true`, `"jsx": "react-jsx"`.
Tạo `vite.config.ts` tích hợp `@vitejs/plugin-react`, `@tailwindcss/vite` và block `test` (`environment: 'jsdom'`, `setupFiles: './src/test/setup.ts'`, `globals: true`).
Tạo `index.html` (title `"Focus Todo"`), `src/index.css` (`@import "tailwindcss";`), `src/test/setup.ts` (`import '@testing-library/jest-dom/vitest';`).

Run: `npm install`
Expected: Cài đặt thành công `node_modules` và `package-lock.json` không lỗi.

- [ ] **Step 2: Viết failing test kiểm tra constants và cấu trúc type nền tảng**

```ts
// src/types/todo.test.ts
import { describe, expect, it } from 'vitest';
import {
  APP_STORAGE_KEY,
  CORRUPTED_BACKUP_KEY,
  CURRENT_SCHEMA_VERSION,
  MAX_BACKUP_FILE_BYTES,
  MAX_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_TOP3_PINNED,
  TIMER_STORAGE_KEY,
  UNDO_TIMEOUT_MS,
  createDefaultTimerState,
} from './todo';

describe('todo domain constants', () => {
  it('exposes exact spec storage keys and limits', () => {
    expect(APP_STORAGE_KEY).toBe('todolist_app_v1');
    expect(TIMER_STORAGE_KEY).toBe('todolist_timer_v1');
    expect(CORRUPTED_BACKUP_KEY).toBe('todolist_app_v1_corrupted_backup');
    expect(CURRENT_SCHEMA_VERSION).toBe(1);
    expect(MAX_TOP3_PINNED).toBe(3);
    expect(MAX_TITLE_LENGTH).toBe(160);
    expect(MAX_NOTE_LENGTH).toBe(500);
    expect(MAX_BACKUP_FILE_BYTES).toBe(5 * 1024 * 1024);
    expect(UNDO_TIMEOUT_MS).toBe(5000);
  });

  it('creates default 25-minute idle timer state', () => {
    const timer = createDefaultTimerState();
    expect(timer).toEqual({
      activeTaskId: null,
      mode: 'focus',
      status: 'idle',
      focusDurationMinutes: 25,
      breakDurationMinutes: 5,
      remainingMs: 25 * 60 * 1000,
      targetEndTimeMs: null,
    });
  });
});
```

- [ ] **Step 3: Chạy test để xác nhận fail trước khi code**

Run: `npx vitest run src/types/todo.test.ts`
Expected: FAIL với lỗi không tìm thấy module `./todo`.

- [ ] **Step 4: Cài đặt `src/types/todo.ts`**

Định nghĩa đầy đủ các interfaces từ mục 4.3 của spec (`Priority`, `TaskStatus`, `SmartView`, `Task`, `FocusLog`, `TimerMode`, `TimerRunStatus`, `FocusDurationMinutes`, `TimerState`, `AppStorageData`), các type phụ trợ (`DailyProgress`, `WeeklyDayStat`, `UndoPayload`, `ImportMode`, `BackupPayload`, `StorageWarningKind`), các hằng số khớp Step 2 và hàm `createDefaultTimerState(): TimerState`.

- [ ] **Step 5: Chạy test và kiểm tra TypeScript compiler**

Run: `npx vitest run src/types/todo.test.ts ; npx tsc --noEmit`
Expected: PASS (2 tests) và `tsc --noEmit` exit code 0.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts index.html src/index.css src/test/setup.ts src/types/todo.ts src/types/todo.test.ts
git commit -m "chore: scaffold React + TS + Vitest project and define todo domain types"
```

---

### Task 2: Local Date Utilities & Web Audio Sound (`Spec 03`, `Spec 04`)

**Files:**
- Create: `src/utils/date.ts`
- Create: `src/utils/sound.ts`
- Test: `src/utils/date.test.ts`

**Interfaces:**
- Consumes: Không.
- Produces:
  - `getLocalDateKey(date?: Date): string`
  - `localDateFromIso(iso: string | null): string | null`
  - `addDaysLocal(dateKey: string, deltaDays: number): string`
  - `getLast7LocalDateKeys(todayKey: string): string[]`
  - `formatDisplayDate(dateKey: string, todayKey: string): string`
  - `formatDurationClock(remainingMs: number): string`
  - `playTimerChime(): void`

- [ ] **Step 1: Viết failing test cho `date.ts` (gồm testcase ranh giới UTC+7)**

```ts
// src/utils/date.test.ts
import { describe, expect, it } from 'vitest';
import {
  addDaysLocal,
  formatDisplayDate,
  formatDurationClock,
  getLast7LocalDateKeys,
  getLocalDateKey,
  localDateFromIso,
} from './date';

describe('date utilities (local timezone safe)', () => {
  it('formats YYYY-MM-DD using local calendar components, not UTC', () => {
    const earlyMorning = new Date(2026, 11, 15, 0, 5, 0); // 00:05 local time
    const lateNight = new Date(2026, 11, 15, 23, 55, 0); // 23:55 local time
    expect(getLocalDateKey(earlyMorning)).toBe('2026-12-15');
    expect(getLocalDateKey(lateNight)).toBe('2026-12-15');
  });

  it('extracts local YYYY-MM-DD from ISO timestamp across timezone boundary', () => {
    const localMidnight = new Date(2026, 11, 15, 0, 5, 0);
    expect(localDateFromIso(localMidnight.toISOString())).toBe('2026-12-15');
    expect(localDateFromIso(null)).toBeNull();
    expect(localDateFromIso('invalid-date')).toBeNull();
  });

  it('computes previous 7 local days ending at todayKey', () => {
    expect(addDaysLocal('2026-12-01', -1)).toBe('2026-11-30');
    expect(getLast7LocalDateKeys('2026-12-15')).toEqual([
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
      '2026-12-15',
    ]);
  });

  it('formats display date badges and mm:ss countdown clock', () => {
    expect(formatDisplayDate('2026-12-15', '2026-12-15')).toBe('Hôm nay');
    expect(formatDisplayDate('2026-12-16', '2026-12-15')).toBe('Ngày mai');
    expect(formatDisplayDate('2026-12-18', '2026-12-15')).toBe('18/12');
    expect(formatDurationClock(18 * 60 * 1000 + 42 * 1000)).toBe('18:42');
    expect(formatDurationClock(500)).toBe('00:01');
    expect(formatDurationClock(0)).toBe('00:00');
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run src/utils/date.test.ts`
Expected: FAIL với lỗi không tìm thấy `./date`.

- [ ] **Step 3: Cài đặt `src/utils/date.ts` và `src/utils/sound.ts`**

- Trong `src/utils/date.ts`: dùng `getFullYear()`, `getMonth() + 1`, `getDate()` cho `getLocalDateKey`; parse `YYYY-MM-DD` qua `new Date(y, m - 1, d)` cho `addDaysLocal` (tránh `Date.parse` UTC); `formatDurationClock` dùng `Math.ceil(Math.max(0, remainingMs) / 1000)` để đồng hồ không nhảy về `00:00` khi còn `500ms`.
- Trong `src/utils/sound.ts`: cài đặt `playTimerChime(): void` tạo tiếng chuông 2 nốt nhẹ bằng `window.AudioContext` (bọc `try/catch` an toàn khi trình duyệt không hỗ trợ hoặc chưa có user gesture).

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run src/utils/date.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/utils/date.ts src/utils/sound.ts src/utils/date.test.ts
git commit -m "feat: add local-timezone date helpers and Web Audio timer chime"
```

---

### Task 3: Pure Task Filtering, Sorting, Top 3 Guards & Statistics (`Spec 01`, `Spec 02`, `Spec 04`)

**Files:**
- Create: `src/utils/taskFilters.ts`
- Test: `src/utils/taskFilters.test.ts`

**Interfaces:**
- Consumes: `Task`, `FocusLog`, `SmartView`, `DailyProgress`, `WeeklyDayStat`, `MAX_TOP3_PINNED` từ `src/types/todo.ts`; `localDateFromIso`, `getLast7LocalDateKeys` từ `src/utils/date.ts`.
- Produces:
  - `filterTasksByView(tasks: Task[], view: SmartView, todayKey: string, options?: { includeDoneInToday?: boolean }): Task[]`
  - `filterTasksBySearch(tasks: Task[], query: string): Task[]`
  - `sortTasks(tasks: Task[], view: SmartView): Task[]`
  - `getSmartViewCounts(tasks: Task[], todayKey: string): Record<SmartView, number>`
  - `getTodayTop3Tasks(tasks: Task[], query?: string): Task[]`
  - `getVisibleTaskList(tasks: Task[], view: SmartView, todayKey: string, query: string, includeDoneInToday: boolean): Task[]`
  - `canPinTaskToTop3(tasks: Task[], taskId: string): { allowed: boolean; reason?: string }`
  - `computeDailyProgress(tasks: Task[], focusLogs: FocusLog[], todayKey: string): DailyProgress`
  - `computeWeeklyPulse(tasks: Task[], focusLogs: FocusLog[], todayKey: string): WeeklyDayStat[]`

- [ ] **Step 1: Viết failing test cho Smart Views, chống trùng Top 3 trên tab `today`, sắp xếp và thống kê**

```ts
// src/utils/taskFilters.test.ts
import { describe, expect, it } from 'vitest';
import type { FocusLog, Task } from '../types/todo';
import {
  canPinTaskToTop3,
  computeDailyProgress,
  computeWeeklyPulse,
  getSmartViewCounts,
  getTodayTop3Tasks,
  getVisibleTaskList,
  sortTasks,
} from './taskFilters';

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Task',
  note: '',
  priority: 'medium',
  dueDate: null,
  isPinnedTop3: false,
  status: 'todo',
  focusMinutesSpent: 0,
  createdAt: '2026-12-15T01:00:00.000Z',
  updatedAt: '2026-12-15T01:00:00.000Z',
  completedAt: null,
  ...overrides,
});

describe('taskFilters & stats', () => {
  const today = '2026-12-15';

  it('computes smart view counts and excludes pinned tasks from lower list only on today view', () => {
    const tasks: Task[] = [
      makeTask({ id: '1', title: 'Pinned today', dueDate: today, isPinnedTop3: true }),
      makeTask({ id: '2', title: 'Unpinned today', dueDate: today, isPinnedTop3: false }),
      makeTask({ id: '3', title: 'Pinned overdue', dueDate: '2026-12-14', isPinnedTop3: true }),
      makeTask({ id: '4', title: 'Upcoming', dueDate: '2026-12-18' }),
      makeTask({ id: '5', title: 'No due todo', dueDate: null }),
      makeTask({ id: '6', title: 'Done item', status: 'done', completedAt: '2026-12-15T04:00:00.000Z' }),
    ];

    expect(getSmartViewCounts(tasks, today)).toEqual({
      today: 3, // id 1, 2, 3
      overdue: 1, // id 3
      upcoming: 1, // id 4
      all: 5, // id 1..5
      done: 1, // id 6
    });

    expect(getTodayTop3Tasks(tasks).map((t) => t.id)).toEqual(['1', '3']);
    expect(getVisibleTaskList(tasks, 'today', today, '', false).map((t) => t.id)).toEqual(['2']);
    // Pinned overdue task still appears in overdue & all views
    expect(getVisibleTaskList(tasks, 'overdue', today, '', false).map((t) => t.id)).toEqual(['3']);
  });

  it('sorts todo views by status, dueDate asc (nulls last), priority desc, createdAt desc', () => {
    const tasks = [
      makeTask({ id: 'no-due-high', priority: 'high', dueDate: null, createdAt: '2026-12-15T05:00:00.000Z' }),
      makeTask({ id: 'today-low', priority: 'low', dueDate: today }),
      makeTask({ id: 'today-high-old', priority: 'high', dueDate: today, createdAt: '2026-12-15T01:00:00.000Z' }),
      makeTask({ id: 'today-high-new', priority: 'high', dueDate: today, createdAt: '2026-12-15T02:00:00.000Z' }),
      makeTask({ id: 'overdue-low', priority: 'low', dueDate: '2026-12-14' }),
    ];

    expect(sortTasks(tasks, 'all').map((t) => t.id)).toEqual([
      'overdue-low',
      'today-high-new',
      'today-high-old',
      'today-low',
      'no-due-high',
    ]);
  });

  it('enforces max 3 pinned tasks', () => {
    const tasks = [
      makeTask({ id: '1', isPinnedTop3: true }),
      makeTask({ id: '2', isPinnedTop3: true }),
      makeTask({ id: '3', isPinnedTop3: true }),
      makeTask({ id: '4', isPinnedTop3: false }),
    ];
    expect(canPinTaskToTop3(tasks, '4').allowed).toBe(false);
    expect(canPinTaskToTop3(tasks, '1').allowed).toBe(true); // unpinning is always allowed
  });

  it('computes todayCohort progress and 7-day pulse accurately', () => {
    const completedLocal = new Date(2026, 11, 15, 10, 0, 0).toISOString();
    const prevDayLocal = new Date(2026, 11, 14, 15, 0, 0).toISOString();
    const tasks = [
      makeTask({ id: '1', dueDate: today, status: 'done', completedAt: completedLocal }),
      makeTask({ id: '2', dueDate: null, isPinnedTop3: true, status: 'todo' }),
      makeTask({ id: '3', dueDate: null, status: 'done', completedAt: completedLocal }), // done today counts in todayCohort
      makeTask({ id: '4', dueDate: '2026-12-14', status: 'done', completedAt: prevDayLocal }),
    ];
    const logs: FocusLog[] = [
      { id: 'l1', taskId: '1', date: today, minutes: 25, completedAt: completedLocal },
      { id: 'l2', taskId: '4', date: '2026-12-14', minutes: 45, completedAt: prevDayLocal },
    ];

    expect(computeDailyProgress(tasks, logs, today)).toEqual({
      completedToday: 2,
      totalToday: 3,
      percent: 67,
      focusMinutesToday: 25,
    });

    const pulse = computeWeeklyPulse(tasks, logs, today);
    expect(pulse).toHaveLength(7);
    expect(pulse[5]).toMatchObject({ dateKey: '2026-12-14', completedCount: 1, focusMinutes: 45 });
    expect(pulse[6]).toMatchObject({ dateKey: '2026-12-15', completedCount: 2, focusMinutes: 25 });
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run src/utils/taskFilters.test.ts`
Expected: FAIL với lỗi không tìm thấy `./taskFilters`.

- [ ] **Step 3: Cài đặt `src/utils/taskFilters.ts`**

Triển khai toàn bộ pure functions theo đúng quy tắc trong mục 3.3.B, 3.4.A, 3.5 của spec:
- `getTodayTop3Tasks(tasks, query)` trả về các task `isPinnedTop3 === true` (lọc theo `query` nếu có), ưu tiên `todo` trước `done` rồi theo thứ tự tạo.
- `getVisibleTaskList`: nếu `view === 'today'`, lọc `isPinnedTop3 === false`; nếu `includeDoneInToday === true` ở tab `today`, gộp thêm các task `status === 'done' && !isPinnedTop3 && (dueDate === todayKey || localDateFromIso(completedAt) === todayKey)`.
- Tab `'done'` sắp xếp theo `completedAt` giảm dần.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run src/utils/taskFilters.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/utils/taskFilters.ts src/utils/taskFilters.test.ts
git commit -m "feat: implement smart view filters, sorting, top-3 guards, and stats logic"
```

---

### Task 4: LocalStorage Persistence & JSON Backup Service (`Spec 05`)

**Files:**
- Create: `src/services/storage.ts`
- Create: `src/services/backup.ts`
- Test: `src/services/storage.test.ts`
- Test: `src/services/backup.test.ts`

**Interfaces:**
- Consumes: `AppStorageData`, `TimerState`, `Task`, `FocusLog`, `BackupPayload`, `ImportMode`, `APP_STORAGE_KEY`, `TIMER_STORAGE_KEY`, `CORRUPTED_BACKUP_KEY`, `CURRENT_SCHEMA_VERSION`, `MAX_BACKUP_FILE_BYTES`, `MAX_TOP3_PINNED`, `createDefaultTimerState` từ `src/types/todo.ts`; `getLocalDateKey` từ `src/utils/date.ts`.
- Produces:
  - `loadAppData(todayKey: string): { data: AppStorageData; corruptedWarning: boolean }`
  - `saveAppData(data: AppStorageData): { ok: boolean; quotaExceeded?: boolean }`
  - `loadTimerState(): TimerState`
  - `saveTimerState(timer: TimerState): void`
  - `createBackupPayload(data: AppStorageData): BackupPayload`
  - `buildBackupFilename(todayKey: string): string`
  - `validateAndParseBackup(rawText: string, fileSizeBytes?: number): { ok: true; payload: BackupPayload } | { ok: false; error: string }`
  - `applyBackupImport(current: AppStorageData, incoming: BackupPayload, mode: ImportMode): { data: AppStorageData; unpinnedOverflowCount: number }`

- [ ] **Step 1: Viết failing tests cho `storage.ts` và `backup.ts` (gồm testcase corrupt JSON, `QuotaExceededError`, >5MB, thiếu `focusLogs`, clamp Top 3, Merge chống trùng)**

```ts
// src/services/storage.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  APP_STORAGE_KEY,
  CORRUPTED_BACKUP_KEY,
  CURRENT_SCHEMA_VERSION,
} from '../types/todo';
import { loadAppData, saveAppData } from './storage';

describe('storage service', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('preserves corrupted JSON into backup key and returns safe empty state with warning', () => {
    localStorage.setItem(APP_STORAGE_KEY, '{broken-json');
    const res = loadAppData('2026-12-15');
    expect(res.corruptedWarning).toBe(true);
    expect(res.data).toEqual({
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastActiveDate: '2026-12-15',
      tasks: [],
      focusLogs: [],
    });
    expect(localStorage.getItem(CORRUPTED_BACKUP_KEY)).toBe('{broken-json');
  });

  it('catches QuotaExceededError on save without throwing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      const err = new DOMException('Quota exceeded', 'QuotaExceededError');
      throw err;
    });
    const res = saveAppData({
      schemaVersion: 1,
      lastActiveDate: '2026-12-15',
      tasks: [],
      focusLogs: [],
    });
    expect(res).toEqual({ ok: false, quotaExceeded: true });
  });
});
```

```ts
// src/services/backup.test.ts
import { describe, expect, it } from 'vitest';
import type { AppStorageData, Task } from '../types/todo';
import { MAX_BACKUP_FILE_BYTES } from '../types/todo';
import {
  applyBackupImport,
  buildBackupFilename,
  validateAndParseBackup,
} from './backup';

const task = (id: string, isPinnedTop3 = false): Task => ({
  id,
  title: `Task ${id}`,
  note: '',
  priority: 'medium',
  dueDate: null,
  isPinnedTop3,
  status: 'todo',
  focusMinutesSpent: 0,
  createdAt: '2026-12-15T01:00:00.000Z',
  updatedAt: '2026-12-15T01:00:00.000Z',
  completedAt: null,
});

describe('backup service', () => {
  it('builds exact backup filename and rejects files larger than 5MB or malformed JSON', () => {
    expect(buildBackupFilename('2026-12-15')).toBe('focus-todo-backup-2026-12-15.json');
    expect(validateAndParseBackup('{}', MAX_BACKUP_FILE_BYTES + 1).ok).toBe(false);
    expect(validateAndParseBackup('{bad').ok).toBe(false);
    expect(validateAndParseBackup(JSON.stringify({ schemaVersion: 99, tasks: [] })).ok).toBe(false);
  });

  it('defaults missing focusLogs to [] and validates focusLogs entries when present', () => {
    const minimal = JSON.stringify({
      schemaVersion: 1,
      tasks: [{ id: '1', title: 'Valid', status: 'todo', priority: 'high' }],
    });
    const parsed = validateAndParseBackup(minimal);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.payload.focusLogs).toEqual([]);
      expect(parsed.payload.tasks[0].note).toBe('');
    }

    const badLogs = JSON.stringify({
      schemaVersion: 1,
      tasks: [],
      focusLogs: [{ id: 'f1', date: 'bad-date', minutes: -5 }],
    });
    expect(validateAndParseBackup(badLogs).ok).toBe(false);
  });

  it('merges tasks and focusLogs without duplicate IDs and clamps Top 3 to max 3', () => {
    const current: AppStorageData = {
      schemaVersion: 1,
      lastActiveDate: '2026-12-15',
      tasks: [task('1', true), task('2', true)],
      focusLogs: [{ id: 'l1', taskId: '1', date: '2026-12-15', minutes: 25, completedAt: '2026-12-15T03:00:00.000Z' }],
    };
    const incoming = {
      schemaVersion: 1 as const,
      exportedAt: '2026-12-15T05:00:00.000Z',
      tasks: [task('1', true), task('3', true), task('4', true)],
      focusLogs: [
        { id: 'l1', taskId: '1', date: '2026-12-15', minutes: 25, completedAt: '2026-12-15T03:00:00.000Z' },
        { id: 'l2', taskId: '3', date: '2026-12-15', minutes: 15, completedAt: '2026-12-15T04:00:00.000Z' },
      ],
    };

    const merged = applyBackupImport(current, incoming, 'merge');
    expect(merged.data.tasks.map((t) => t.id)).toEqual(['1', '2', '3', '4']);
    expect(merged.data.tasks.filter((t) => t.isPinnedTop3).map((t) => t.id)).toEqual(['1', '2', '3']);
    expect(merged.unpinnedOverflowCount).toBe(1);
    expect(merged.data.focusLogs.map((l) => l.id)).toEqual(['l1', 'l2']);
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run src/services/storage.test.ts src/services/backup.test.ts`
Expected: FAIL với lỗi không tìm thấy module.

- [ ] **Step 3: Cài đặt `src/services/storage.ts` và `src/services/backup.ts`**

- `storage.ts`: đọc/parse an toàn, backup chuỗi hỏng sang `CORRUPTED_BACKUP_KEY` nếu không parse được hoặc thiếu `schemaVersion`/`tasks`, bắt `QuotaExceededError`, load/save `TimerState` vào `TIMER_STORAGE_KEY`.
- `backup.ts`: kiểm tra `fileSizeBytes <= MAX_BACKUP_FILE_BYTES`, chuẩn hóa trường tùy chọn khi import (`note`, `dueDate`, `isPinnedTop3`, `focusMinutesSpent`, `createdAt`, `updatedAt`, `completedAt`), validate `focusLogs` (`id`, `date` khớp `/^\d{4}-\d{2}-\d{2}$/`, `minutes > 0`), hỗ trợ `'replace'` và `'merge'`, clamp tối đa 3 task `isPinnedTop3 = true`.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run src/services/storage.test.ts src/services/backup.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/services/storage.ts src/services/backup.ts src/services/storage.test.ts src/services/backup.test.ts
git commit -m "feat: add resilient localStorage persistence and JSON backup import/export"
```

---

### Task 5: Core Todo Store Hook (`useTodoStore` — `Spec 01`, `Spec 02`, `Spec 05`)

**Files:**
- Create: `src/hooks/useTodoStore.ts`
- Test: `src/hooks/useTodoStore.test.ts`

**Interfaces:**
- Consumes: `storage.ts`, `backup.ts`, `taskFilters.ts`, `date.ts`, `todo.ts`.
- Produces:
  - Hook `useTodoStore(): UseTodoStoreReturn` quản lý state: `tasks`, `focusLogs`, `activeView`, `searchQuery`, `includeDoneInToday`, `undoState`, `storageWarning`, `top3Notice`, `todayKey`
  - Actions: `setActiveView`, `setSearchQuery`, `setIncludeDoneInToday`, `addTask(input)`, `updateTask(id, patch)`, `toggleTaskStatus(id)`, `deleteTask(id)`, `undoDelete()`, `dismissUndo()`, `clearDoneTasks()`, `togglePinTop3(id)`, `recordFocusCompletion(taskId, minutes)`, `importBackup(payload, mode)`, `dismissStorageWarning()`

- [ ] **Step 1: Viết failing tests cho CRUD, Quick Add ngữ cảnh tab `today`, Undo 5s (kể cả kịch bản slot Top 3 đầy), và Rollover qua ngày mới**

```tsx
// src/hooks/useTodoStore.test.ts
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_STORAGE_KEY } from '../types/todo';
import { useTodoStore } from './useTodoStore';

describe('useTodoStore', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('auto-assigns today dueDate when quick-adding on today view and switches from done view', () => {
    const { result } = renderHook(() => useTodoStore());
    expect(result.current.activeView).toBe('today');

    act(() => {
      const res = result.current.addTask({ title: '  Viết spec  ' });
      expect(res.ok).toBe(true);
    });
    expect(result.current.tasks[0].title).toBe('Viết spec');
    expect(result.current.tasks[0].dueDate).toBe('2026-12-15');

    act(() => result.current.setActiveView('done'));
    act(() => {
      result.current.addTask({ title: 'Việc mới từ tab done' });
    });
    expect(result.current.activeView).toBe('all');
    expect(result.current.tasks).toHaveLength(2);
  });

  it('rejects empty or whitespace title on add and update', () => {
    const { result } = renderHook(() => useTodoStore());
    act(() => {
      expect(result.current.addTask({ title: '   ' }).ok).toBe(false);
    });
    expect(result.current.tasks).toHaveLength(0);

    act(() => {
      result.current.addTask({ title: 'Valid title' });
    });
    const id = result.current.tasks[0].id;
    act(() => {
      expect(result.current.updateTask(id, { title: '   ' }).ok).toBe(false);
    });
    expect(result.current.tasks[0].title).toBe('Valid title');
  });

  it('supports 5s undo on delete and drops pinned flag if 3 slots filled meanwhile', () => {
    const { result } = renderHook(() => useTodoStore());
    act(() => {
      result.current.addTask({ title: 'A' });
      result.current.addTask({ title: 'B' });
      result.current.addTask({ title: 'C' });
      result.current.addTask({ title: 'D' });
    });
    const [d, c, b, a] = result.current.tasks;
    act(() => {
      result.current.togglePinTop3(a.id);
      result.current.togglePinTop3(b.id);
      result.current.togglePinTop3(c.id);
      result.current.deleteTask(a.id);
    });
    expect(result.current.undoState?.task.id).toBe(a.id);

    // Fill 3rd slot with D while A is in undo buffer
    act(() => {
      result.current.togglePinTop3(d.id);
      result.current.undoDelete();
    });
    const restoredA = result.current.tasks.find((t) => t.id === a.id);
    expect(restoredA).toBeDefined();
    expect(restoredA?.isPinnedTop3).toBe(false);

    // Undo buffer expires after 5000ms
    act(() => {
      result.current.deleteTask(b.id);
      vi.advanceTimersByTime(5001);
    });
    expect(result.current.undoState).toBeNull();
  });

  it('unpins only completed Top 3 tasks on new day rollover', () => {
    localStorage.setItem(
      APP_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 1,
        lastActiveDate: '2026-12-14',
        tasks: [
          {
            id: 'done-top',
            title: 'Done yesterday',
            note: '',
            priority: 'medium',
            dueDate: '2026-12-14',
            isPinnedTop3: true,
            status: 'done',
            focusMinutesSpent: 25,
            createdAt: '2026-12-14T02:00:00.000Z',
            updatedAt: '2026-12-14T03:00:00.000Z',
            completedAt: '2026-12-14T03:00:00.000Z',
          },
          {
            id: 'todo-top',
            title: 'Carry over',
            note: '',
            priority: 'high',
            dueDate: '2026-12-14',
            isPinnedTop3: true,
            status: 'todo',
            focusMinutesSpent: 0,
            createdAt: '2026-12-14T02:00:00.000Z',
            updatedAt: '2026-12-14T02:00:00.000Z',
            completedAt: null,
          },
        ],
        focusLogs: [],
      }),
    );

    const { result } = renderHook(() => useTodoStore());
    expect(result.current.tasks.find((t) => t.id === 'done-top')?.isPinnedTop3).toBe(false);
    expect(result.current.tasks.find((t) => t.id === 'todo-top')?.isPinnedTop3).toBe(true);
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run src/hooks/useTodoStore.test.ts`
Expected: FAIL với lỗi không tìm thấy `./useTodoStore`.

- [ ] **Step 3: Cài đặt `src/hooks/useTodoStore.ts`**

Xử lý khởi tạo từ `loadAppData(todayKey)` + rollover ngay lúc mount, validation độ dài `title` (`1..160`) và `note` (`<= 500`), quản lý `undoTimerRef` (clear timer cũ khi xóa liên tiếp hoặc hết 5000ms), và tự lưu xuống `localStorage` mỗi khi `tasks` / `focusLogs` thay đổi.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run src/hooks/useTodoStore.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useTodoStore.ts src/hooks/useTodoStore.test.ts
git commit -m "feat: implement useTodoStore hook with CRUD, 5s undo, top-3 guards, and day rollover"
```

---

### Task 6: Timestamp-Based Focus Timer Hook (`useFocusTimer` — `Spec 03`)

**Files:**
- Create: `src/hooks/useFocusTimer.ts`
- Test: `src/hooks/useFocusTimer.test.ts`

**Interfaces:**
- Consumes: `TimerState`, `FocusDurationMinutes`, `createDefaultTimerState` từ `src/types/todo.ts`; `loadTimerState`, `saveTimerState` từ `src/services/storage.ts`; `formatDurationClock` từ `src/utils/date.ts`; `playTimerChime` từ `src/utils/sound.ts`.
- Produces:
  - Hook `useFocusTimer(options: { activeTaskTitle: string | null; onFocusComplete: (taskId: string | null, minutes: number) => void }): UseFocusTimerReturn`
  - Methods: `startFocus(taskId: string | null)`, `pauseTimer()`, `resumeTimer()`, `resetTimer()`, `startBreak()`, `setFocusDuration(minutes: FocusDurationMinutes)`, `toggleMute()`, `stopIfMatchesTask(taskId: string)`

- [ ] **Step 1: Viết failing tests cho timer chính xác theo timestamp, khôi phục sau reload khi đã quá hạn, đổi `document.title`, và dừng khi task bị xóa/hoàn thành**

```ts
// src/hooks/useFocusTimer.test.ts
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TIMER_STORAGE_KEY } from '../types/todo';
import { useFocusTimer } from './useFocusTimer';

describe('useFocusTimer', () => {
  beforeEach(() => {
    localStorage.clear();
    document.title = 'Focus Todo';
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15, 10, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down using real timestamps, updates document.title, and logs completion', () => {
    const onFocusComplete = vi.fn();
    const { result } = renderHook(() =>
      useFocusTimer({ activeTaskTitle: 'Viết báo cáo', onFocusComplete }),
    );

    act(() => result.current.setFocusDuration(15));
    act(() => result.current.startFocus('t1'));

    expect(result.current.timer.status).toBe('running');
    expect(document.title).toBe('[15:00] Viết báo cáo - Focus Todo');

    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000 + 300);
    });

    expect(result.current.timer.status).toBe('completed');
    expect(onFocusComplete).toHaveBeenCalledWith('t1', 15);
    expect(document.title).toBe('Focus Todo');
  });

  it('finalizes an expired running session immediately on mount after reload', () => {
    const pastEnd = Date.now() - 1000;
    localStorage.setItem(
      TIMER_STORAGE_KEY,
      JSON.stringify({
        activeTaskId: 't2',
        mode: 'focus',
        status: 'running',
        focusDurationMinutes: 25,
        breakDurationMinutes: 5,
        remainingMs: 5000,
        targetEndTimeMs: pastEnd,
      }),
    );

    const onFocusComplete = vi.fn();
    const { result } = renderHook(() =>
      useFocusTimer({ activeTaskTitle: 'Task cũ', onFocusComplete }),
    );

    expect(result.current.timer.status).toBe('completed');
    expect(onFocusComplete).toHaveBeenCalledWith('t2', 25);
  });

  it('resets to idle if active task is deleted or marked done', () => {
    const onFocusComplete = vi.fn();
    const { result } = renderHook(() =>
      useFocusTimer({ activeTaskTitle: 'Task A', onFocusComplete }),
    );

    act(() => result.current.startFocus('t1'));
    act(() => result.current.stopIfMatchesTask('t1'));

    expect(result.current.timer.status).toBe('idle');
    expect(result.current.timer.activeTaskId).toBeNull();
    expect(onFocusComplete).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run src/hooks/useFocusTimer.test.ts`
Expected: FAIL với lỗi không tìm thấy `./useFocusTimer`.

- [ ] **Step 3: Cài đặt `src/hooks/useFocusTimer.ts`**

Lưu `targetEndTimeMs = Date.now() + remainingMs` khi `startFocus`/`resumeTimer`/`startBreak`; tick mỗi `250ms` bằng `setInterval`; dùng ref hoặc guard chống double-fire `onFocusComplete` khi session vừa hết giờ; lưu `TimerState` xuống `saveTimerState` mỗi lần chuyển trạng thái (không lưu mỗi 250ms để tránh ghi `localStorage` thừa).

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run src/hooks/useFocusTimer.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/hooks/useFocusTimer.ts src/hooks/useFocusTimer.test.ts
git commit -m "feat: add timestamp-based useFocusTimer hook with reload recovery"
```

---

### Task 7: Layout Shell, Header, Sidebar & Weekly Pulse Chart (`Spec 04`)

**Files:**
- Create: `src/components/HeaderBar.tsx`
- Create: `src/components/WeeklyPulseChart.tsx`
- Create: `src/components/Sidebar.tsx`
- Test: `src/components/Sidebar.test.tsx`

**Interfaces:**
- Consumes: `DailyProgress`, `SmartView`, `WeeklyDayStat` từ `src/types/todo.ts`.
- Produces:
  - `HeaderBar({ dailyProgress, onOpenBackup }: HeaderBarProps)`
  - `WeeklyPulseChart({ stats }: { stats: WeeklyDayStat[] })`
  - `Sidebar({ activeView, counts, weeklyStats, onSelectView, onExportJson, onTriggerImport }: SidebarProps)`

- [ ] **Step 1: Viết failing component tests cho `Sidebar` & `WeeklyPulseChart` & `HeaderBar`**

```tsx
// src/components/Sidebar.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { WeeklyDayStat } from '../types/todo';
import { HeaderBar } from './HeaderBar';
import { Sidebar } from './Sidebar';

const emptyStats: WeeklyDayStat[] = [
  '2026-12-09',
  '2026-12-10',
  '2026-12-11',
  '2026-12-12',
  '2026-12-13',
  '2026-12-14',
  '2026-12-15',
].map((dateKey) => ({ dateKey, label: dateKey.slice(8), completedCount: 0, focusMinutes: 0 }));

describe('HeaderBar & Sidebar', () => {
  it('renders daily progress summary and smart view counters', async () => {
    const user = userEvent.setup();
    const onSelectView = vi.fn();

    render(
      <>
        <HeaderBar
          dailyProgress={{ completedToday: 2, totalToday: 5, percent: 40, focusMinutesToday: 50 }}
          onOpenBackup={vi.fn()}
        />
        <Sidebar
          activeView="today"
          counts={{ today: 5, overdue: 1, upcoming: 4, all: 9, done: 12 }}
          weeklyStats={emptyStats}
          onSelectView={onSelectView}
          onExportJson={vi.fn()}
          onTriggerImport={vi.fn()}
        />
      </>,
    );

    expect(screen.getByText(/2\/5 việc \(40%\)/)).toBeInTheDocument();
    expect(screen.getByText(/50p tập trung/)).toBeInTheDocument();
    expect(screen.getByText(/Hoàn thành việc đầu tiên để bắt đầu chuỗi nhịp độ/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Quá hạn/ }));
    expect(onSelectView).toHaveBeenCalledWith('overdue');
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run src/components/Sidebar.test.tsx`
Expected: FAIL với lỗi không tìm thấy module.

- [ ] **Step 3: Cài đặt `HeaderBar.tsx`, `WeeklyPulseChart.tsx`, `Sidebar.tsx`**

- `HeaderBar`: thanh tiến độ phần trăm trực quan + copy `Hôm nay: {completedToday}/{totalToday} việc ({percent}%) • {focusMinutesToday}p tập trung` + nút `Sao lưu JSON`.
- `WeeklyPulseChart`: vẽ 7 cột tương đối theo giá trị lớn nhất trong 7 ngày, tooltip `Ngày DD/MM: X việc xong • Y phút tập trung`, hiển thị thông điệp khích lệ khi cả 7 ngày bằng 0.
- `Sidebar`: 5 Smart Views kèm badge số đếm (desktop sidebar bên trái + mobile tab ngang + nút mở ngăn phụ Thống kê/Backup).

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run src/components/Sidebar.test.tsx`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add src/components/HeaderBar.tsx src/components/WeeklyPulseChart.tsx src/components/Sidebar.tsx src/components/Sidebar.test.tsx
git commit -m "feat: add HeaderBar, Sidebar smart views, and WeeklyPulseChart components"
```

---

### Task 8: Focus Timer Banner, Today Top 3 Panel & Task CRUD UI (`Spec 01`, `Spec 02`, `Spec 03`)

**Files:**
- Create: `src/components/FocusTimerBanner.tsx`
- Create: `src/components/TodayFocusPanel.tsx`
- Create: `src/components/QuickAddForm.tsx`
- Create: `src/components/TaskItem.tsx`
- Create: `src/components/TaskList.tsx`
- Create: `src/components/TaskEditModal.tsx`
- Test: `src/components/TaskFlow.test.tsx`

**Interfaces:**
- Consumes: `Task`, `Priority`, `SmartView`, `TimerState`, `FocusDurationMinutes` từ `src/types/todo.ts`; `formatDisplayDate`, `formatDurationClock` từ `src/utils/date.ts`.
- Produces:
  - `FocusTimerBanner`: nhận `timer`, `activeTaskTitle`, `isMuted`, callbacks (`onPause`, `onResume`, `onReset`, `onStartBreak`, `onSelectDuration`, `onToggleMute`, `onCompleteActiveTask`); hiển thị cố định trên desktop khi timer không `idle` (hoặc luôn có trigger nhỏ chọn 15/25/45p), và ghim cạnh dưới ở mobile `< 768px`.
  - `TodayFocusPanel`: hiển thị vùng Top 3 (tối đa 3 slot, có slot trống hướng dẫn khi `< 3`, hiển thị gạch ngang + `Gỡ ★` cho task đã `done`), kèm `top3Notice` nếu có.
  - `QuickAddForm`: input thêm nhanh + quick selectors (Hạn: Hôm nay / Ngày mai / Chọn ngày / Không hạn; Ưu tiên; Ghi chú).
  - `TaskItem`, `TaskList`, `TaskEditModal`: hỗ trợ double-click sửa nhanh tiêu đề (`Enter` lưu, `Esc` hủy, chặn chuỗi rỗng), nút `✎` (`aria-label="Sửa công việc"`) mở `TaskEditModal`, nút `▶` (`aria-label="Bắt đầu tập trung"`), nút `★` (`aria-label="Ghim Top 3"` hoặc `"Gỡ khỏi Top 3"`), nút `🗑` (`aria-label="Xóa công việc"`), empty state riêng khi mọi việc hôm nay đều nằm trong Top 3 (`"Tất cả việc hôm nay đã được đưa vào vùng Tập trung ở trên"`).

- [ ] **Step 1: Viết failing tests cho luồng QuickAdd, sửa inline/modal, ghim Top 3 & FocusTimerBanner**

```tsx
// src/components/TaskFlow.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Task } from '../types/todo';
import { QuickAddForm } from './QuickAddForm';
import { TaskItem } from './TaskItem';
import { TaskList } from './TaskList';
import { TodayFocusPanel } from './TodayFocusPanel';

const sampleTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Chuẩn bị slide',
  note: '',
  priority: 'high',
  dueDate: '2026-12-15',
  isPinnedTop3: false,
  status: 'todo',
  focusMinutesSpent: 0,
  createdAt: '2026-12-15T01:00:00.000Z',
  updatedAt: '2026-12-15T01:00:00.000Z',
  completedAt: null,
  ...overrides,
});

describe('Task UI components', () => {
  it('submits quick add on Enter and resets input', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockReturnValue({ ok: true });
    render(<QuickAddForm activeView="today" todayKey="2026-12-15" onAdd={onAdd} />);

    const input = screen.getByPlaceholderText(/Thêm công việc mới/i);
    await user.type(input, 'Gửi báo cáo{enter}');

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Gửi báo cáo' }),
    );
    expect(input).toHaveValue('');
  });

  it('rejects blank inline title edit and restores original title on Enter', async () => {
    const user = userEvent.setup();
    const onInlineRename = vi.fn().mockReturnValue({ ok: false, error: 'Tiêu đề không được để trống' });
    render(
      <TaskItem
        task={sampleTask()}
        todayKey="2026-12-15"
        isTimerActiveOnTask={false}
        onToggleStatus={vi.fn()}
        onInlineRename={onInlineRename}
        onOpenEdit={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
        onStartFocus={vi.fn()}
      />,
    );

    await user.dblClick(screen.getByText('Chuẩn bị slide'));
    const editBox = screen.getByDisplayValue('Chuẩn bị slide');
    await user.clear(editBox);
    await user.type(editBox, '   {enter}');

    expect(onInlineRename).toHaveBeenCalledWith('t1', '   ');
    expect(screen.getByText(/Tiêu đề không được để trống/)).toBeInTheDocument();
  });

  it('shows dedicated empty message in today TaskList when tasks exist in Top 3', () => {
    render(
      <>
        <TodayFocusPanel
          pinnedTasks={[sampleTask({ isPinnedTop3: true })]}
          todayKey="2026-12-15"
          activeTimerTaskId={null}
          top3Notice={null}
          onToggleStatus={vi.fn()}
          onInlineRename={vi.fn()}
          onOpenEdit={vi.fn()}
          onDelete={vi.fn()}
          onTogglePin={vi.fn()}
          onStartFocus={vi.fn()}
        />
        <TaskList
          tasks={[]}
          activeView="today"
          todayKey="2026-12-15"
          hasPinnedTodayTasks={true}
          searchQuery=""
          onSearchChange={vi.fn()}
          includeDoneInToday={false}
          onToggleIncludeDone={vi.fn()}
          onClearDone={vi.fn()}
          activeTimerTaskId={null}
          onToggleStatus={vi.fn()}
          onInlineRename={vi.fn()}
          onOpenEdit={vi.fn()}
          onDelete={vi.fn()}
          onTogglePin={vi.fn()}
          onStartFocus={vi.fn()}
        />
      </>,
    );

    expect(
      screen.getByText(/Tất cả việc hôm nay đã được đưa vào vùng Tập trung ở trên/),
    ).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run src/components/TaskFlow.test.tsx`
Expected: FAIL với lỗi không tìm thấy module.

- [ ] **Step 3: Cài đặt 6 components (`FocusTimerBanner`, `TodayFocusPanel`, `QuickAddForm`, `TaskItem`, `TaskList`, `TaskEditModal`)**

Đảm bảo:
- `QuickAddForm`: hiển thị gợi ý nhỏ khi ở tab `today` (`Mặc định gắn hạn Hôm nay`), có thể chọn nhanh `Không hạn` / `Ngày mai` / `Chọn ngày`.
- `TaskEditModal`: validate `title` (`1..160`), `note` (`<= 500`), cho phép xóa hạn chót (`dueDate = null`).
- `FocusTimerBanner`: hiển thị nút chọn nhanh `15p`, `25p`, `45p` khi ở trạng thái `idle`, và nút `Tạm dừng`/`Tiếp tục`, `Hoàn thành việc này`, `Nghỉ 5p`, `Đặt lại`, nút bật/tắt tiếng chuông.

- [ ] **Step 4: Chạy test để xác nhận pass**

Run: `npx vitest run src/components/TaskFlow.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/components/FocusTimerBanner.tsx src/components/TodayFocusPanel.tsx src/components/QuickAddForm.tsx src/components/TaskItem.tsx src/components/TaskList.tsx src/components/TaskEditModal.tsx src/components/TaskFlow.test.tsx
git commit -m "feat: add FocusTimerBanner, TodayFocusPanel, QuickAddForm, and Task CRUD UI"
```

---

### Task 9: Modals, Undo Toast & Full App Integration (`App.tsx` — `Spec 01`..`05`)

**Files:**
- Create: `src/components/ConfirmDialog.tsx`
- Create: `src/components/UndoToast.tsx`
- Create: `src/components/BackupModal.tsx`
- Create: `src/App.tsx`
- Create: `src/main.tsx`
- Test: `src/App.test.tsx`

**Interfaces:**
- Consumes: Tất cả hooks (`useTodoStore`, `useFocusTimer`), services (`exportBackupJson`, `validateAndParseBackup`), utils (`taskFilters`), và UI components từ Tasks 2–8.
- Produces:
  - `ConfirmDialog({ open, title, message, confirmLabel, variant, onConfirm, onCancel })`
  - `UndoToast({ undoState, onUndo, onDismiss })`
  - `BackupModal({ open, tasksCount, focusLogsCount, onClose, onExport, onConfirmImport })`
  - `App()` gắn kết trọn vẹn toàn bộ luồng, bao gồm:
    - Confirm đổi task khi bấm `▶` trên Task B trong lúc Task A đang chạy/tạm dừng (`"Dừng phiên của '[Task A]' để chuyển sang '[Task B]'?"`, nút xác nhận `"Chuyển phiên"`).
    - Tự động gọi `stopIfMatchesTask(id)` khi xóa hoặc đánh dấu hoàn thành task đang chạy Timer.
    - Banner cảnh báo khi phát hiện `storageWarning` (`corrupted` hoặc `quota`).

- [ ] **Step 1: Viết failing integration tests cho `App.tsx` (luồng CRUD + Undo, chuyển task khi timer đang chạy, dọn sạch việc xong có confirm, và Export/Import JSON)**

```tsx
// src/App.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

describe('App integration flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds, edits, deletes with undo, and confirms switching active focus task', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/Thêm công việc mới/i);
    await user.type(input, 'Task Một{enter}');
    await user.type(input, 'Task Hai{enter}');

    expect(screen.getByText('Task Một')).toBeInTheDocument();
    expect(screen.getByText('Task Hai')).toBeInTheDocument();

    // Start focus on Task Hai, then try starting Task Một -> asks confirmation
    const startButtons = screen.getAllByRole('button', { name: /Bắt đầu tập trung/i });
    await user.click(startButtons[0]);
    await user.click(startButtons[1]);
    expect(screen.getByText(/Dừng phiên của/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Chuyển phiên/i }));

    // Delete Task Một and Undo within 5s
    const deleteButtons = screen.getAllByRole('button', { name: /Xóa công việc/i });
    await user.click(deleteButtons[0]);
    expect(screen.getByRole('button', { name: /Hoàn tác/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Hoàn tác/i }));
    expect(screen.getByText('Task Một')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận fail**

Run: `npx vitest run src/App.test.tsx`
Expected: FAIL với lỗi không tìm thấy `./App` hoặc thành phần chưa tồn tại.

- [ ] **Step 3: Cài đặt `ConfirmDialog.tsx`, `UndoToast.tsx`, `BackupModal.tsx`, `App.tsx`, `main.tsx`**

Đảm bảo `BackupModal` hiển thị rõ số lượng task và focusLogs đọc được từ file, cho phép chọn `Ghi đè toàn bộ` (mặc định) hoặc `Hợp nhất (Merge)`, hiển thị lỗi validation chi tiết nếu file không hợp lệ.

- [ ] **Step 4: Chạy toàn bộ test suite và build production**

Run: `npx vitest run ; npx tsc --noEmit ; npm run build`
Expected: Tất cả tests PASS, `tsc --noEmit` exit code 0, `vite build` tạo `dist/` thành công không cảnh báo lỗi.

- [ ] **Step 5: Commit**

```bash
git add src/components/ConfirmDialog.tsx src/components/UndoToast.tsx src/components/BackupModal.tsx src/App.tsx src/main.tsx src/App.test.tsx
git commit -m "feat: integrate full Focus Todo List application with backup modal and dialogs"
```
