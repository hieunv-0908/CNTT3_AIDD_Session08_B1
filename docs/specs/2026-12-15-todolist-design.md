# Đặc tả Tổng quan & Kiến trúc Web Todo List Cá nhân (Master Spec)

- **Ngày lập:** 2026-12-15
- **Mục tiêu:** Ứng dụng web quản lý công việc cá nhân (1 người dùng trên trình duyệt), kết hợp thao tác cốt lõi Thêm – Sửa – Xóa mượt mà với 2 nhóm tính năng nổi bật: **Tập trung hôm nay (Top 3 + Focus Timer)** và **Bộ lọc thông minh (Smart Views) + Nhịp độ 7 ngày**.
- **Cấu trúc bộ Spec:** Tài liệu này giữ vai trò **Spec Tổng quan & Kiến trúc dùng chung**. Toàn bộ quy tắc nghiệp vụ, luồng UX và test cases chi tiết của từng chức năng được tách riêng thành 5 spec độc lập bên dưới để dễ đọc, dễ bảo trì và dễ triển khai từng phần.

---

## 1. Danh mục các Spec Chức năng con

| STT | Spec file | Phạm vi phụ trách |
| :---: | :--- | :--- |
| 01 | [spec-01-task-crud.md](./2026-12-15-spec-01-task-crud.md) | Thêm nhanh (Quick Add), Xem/Tìm kiếm/Sắp xếp, Sửa inline & Modal, Đánh dấu hoàn thành, Xóa đơn lẻ + Undo 5s, Xóa hàng loạt |
| 02 | [spec-02-today-top3.md](./2026-12-15-spec-02-today-top3.md) | Vùng "Tập trung hôm nay" (Top 3), quy tắc ghim/gỡ ghim, chống trùng hiển thị ở tab `Hôm nay`, dọn tự động qua ngày mới |
| 03 | [spec-03-focus-timer.md](./2026-12-15-spec-03-focus-timer.md) | Bộ đếm Pomodoro (`15/25/45p` & nghỉ `5p`), đơn nhiệm, đếm theo `targetEndTimeMs`, khôi phục sau F5, âm báo & `document.title` |
| 04 | [spec-04-smart-views-and-stats.md](./2026-12-15-spec-04-smart-views-and-stats.md) | 5 Smart Views, chuẩn ngày địa phương `YYYY-MM-DD`, Thanh tiến độ ngày (`todayCohort`), Biểu đồ Nhịp độ 7 ngày |
| 05 | [spec-05-storage-and-backup.md](./2026-12-15-spec-05-storage-and-backup.md) | Lưu trữ `localStorage` tách 2 key, xử lý lỗi JSON hỏng / `QuotaExceededError`, Export & Import JSON (Replace / Merge) |

---

## 2. Mục tiêu, Ngoài phạm vi & Điều cần tránh

### 2.1. Mục tiêu (Goals)
1. **Nhập liệu và cập nhật siêu nhanh:** Thêm việc mới dưới 5 giây; sửa, hoàn thành hoặc xóa không gây gián đoạn.
2. **Chuyển từ "ghi nhớ" sang "làm xong":** Giới hạn 3 việc trọng tâm mỗi ngày kèm đồng hồ Pomodoro gắn trực tiếp trên từng việc.
3. **Không bỏ sót việc gấp & giữ động lực:** Tự phân loại việc theo hạn (`Quá hạn`, `Hôm nay`, `Sắp tới`) và hiển thị tiến độ ngày + chuỗi 7 ngày.
4. **Tự chủ dữ liệu cá nhân:** Chạy thuần client-side, không cần tài khoản, sao lưu/khôi phục qua JSON.

### 2.2. Ngoài phạm vi (Non-Goals)
- Đăng nhập, phân quyền, đồng bộ cloud đa thiết bị theo thời gian thực.
- Chia sẻ công việc nhóm, bình luận, nhắc nhở qua email/push server.
- Lịch kéo-thả dạng Full Calendar hoặc quy tắc lặp lại định kỳ phức tạp (recurring tasks).

### 2.3. Điều cần tránh (Anti-Goals)
- Form thêm việc bắt buộc quá nhiều trường gây ngại nhập liệu.
- Chuyển tab lọc làm mất hoặc reset đồng hồ Focus Timer đang chạy.
- Mất dữ liệu âm thầm khi `localStorage` lỗi hoặc xóa nhầm việc không có đường hoàn tác (Undo).

---

## 3. Ràng buộc Hệ thống & Kiến trúc Kỹ thuật

### 3.1. Ràng buộc toàn cục
- **Client-Side SPA:** Không backend/API server.
- **Tech Stack:** React 18+, TypeScript (`strict: true`), Vite, Tailwind CSS, `lucide-react`, Vitest + React Testing Library.
- **Múi giờ địa phương:** Mọi phép tính ngày phải dùng chuỗi `'YYYY-MM-DD'` theo giờ địa phương, tuyệt đối không dùng `new Date().toISOString().slice(0, 10)`.
- **Lý do chọn React + TypeScript:** Quản lý đồng thời bộ đếm thời gian chạy nền, undo toast, bộ lọc động và thống kê 7 ngày sạch sẽ và an toàn hơn Vanilla JS thuần; tách riêng lớp `storage` để có thể mở rộng về sau.

### 3.2. Bố cục tổng thể (Desktop & Mobile)

```text
+-----------------------------------------------------------------------------------+
| HeaderBar: [Logo] My Focus Todo   Hôm nay: 2/5 (40%) • 50p tập trung   [Sao lưu]  |
+-----------------------+-----------------------------------------------------------+
| Sidebar (Desktop)     | FocusTimerBanner (độc lập ở App.tsx - giữ xuyên suốt tab) |
| - Smart Views (5 tab) | TodayFocusPanel (chỉ hiện khi activeView === 'today')     |
| - WeeklyPulseChart    | QuickAddForm                                              |
| - Export / Import     | TaskList (Thanh tìm kiếm + danh sách TaskItem)            |
+-----------------------+-----------------------------------------------------------+
```

- **Mobile (`< 768px`):** Sidebar chuyển thành thanh tab cuộn ngang phía trên + ngăn phụ cho Nhịp độ 7 ngày & Sao lưu JSON; `FocusTimerBanner` (khi đang chạy/tạm dừng/vừa hoàn tất) ghim cố định ở cạnh dưới màn hình.

### 3.3. Cấu trúc thư mục (`src/`)

```text
src/
├── types/todo.ts            # Single source of truth cho các interfaces dùng chung
├── utils/
│   ├── date.ts              # Xử lý ngày địa phương YYYY-MM-DD, 7 ngày gần nhất
│   ├── taskFilters.ts       # Smart Views, sort, search, Top 3 guards, Daily/7-day stats
│   └── sound.ts             # Web Audio API chime beep
├── services/
│   ├── storage.ts           # Đọc/ghi localStorage, schema migration, error handling
│   └── backup.ts            # Export JSON & validate/merge/import JSON
├── hooks/
│   ├── useTodoStore.ts      # State tổng, CRUD, Undo 5s, rollover qua ngày mới
│   └── useFocusTimer.ts     # Timestamp-based Pomodoro timer + persist + document.title
└── components/              # HeaderBar, Sidebar, WeeklyPulseChart, FocusTimerBanner,
                             # TodayFocusPanel, QuickAddForm, TaskList, TaskItem,
                             # TaskEditModal, BackupModal, ConfirmDialog, UndoToast
```

### 3.4. Schema & Interfaces dùng chung (`src/types/todo.ts`)

```ts
export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'done';
export type SmartView = 'today' | 'overdue' | 'upcoming' | 'all' | 'done';

export interface Task {
  id: string;
  title: string;             // 1–160 ký tự sau trim()
  note: string;              // tối đa 500 ký tự
  priority: Priority;
  dueDate: string | null;    // 'YYYY-MM-DD' theo giờ địa phương
  isPinnedTop3: boolean;     // Tối đa 3 task trong toàn hệ thống
  status: TaskStatus;
  focusMinutesSpent: number; // >= 0
  createdAt: string;         // ISO 8601
  updatedAt: string;         // ISO 8601
  completedAt: string | null;// ISO 8601
}

export interface FocusLog {
  id: string;
  taskId: string | null;
  date: string;              // 'YYYY-MM-DD' theo giờ địa phương
  minutes: number;           // > 0
  completedAt: string;       // ISO 8601
}

export type TimerMode = 'focus' | 'break';
export type TimerRunStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface TimerState {
  activeTaskId: string | null;
  mode: TimerMode;
  status: TimerRunStatus;
  focusDurationMinutes: 15 | 25 | 45;
  breakDurationMinutes: 5;
  remainingMs: number;
  targetEndTimeMs: number | null;
}

export interface AppStorageData {
  schemaVersion: 1;
  lastActiveDate: string;    // 'YYYY-MM-DD'
  tasks: Task[];
  focusLogs: FocusLog[];
}
```
