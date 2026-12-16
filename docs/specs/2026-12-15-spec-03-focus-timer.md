# Spec 03: Bộ đếm Focus Timer (Pomodoro Tích hợp trên Task)

- **Spec cha:** [Master Overview & Architecture](./2026-12-15-todolist-design.md)
- **Phạm vi:** Bộ đếm thời gian tập trung Pomodoro gắn với công việc, cơ chế đơn nhiệm, đồng bộ thời gian thực qua `targetEndTimeMs`, khôi phục sau F5/reload, âm báo Web Audio API và `document.title`.
- **Module liên quan:** `src/hooks/useFocusTimer.ts`, `src/utils/sound.ts`, `src/services/storage.ts`, `src/components/FocusTimerBanner.tsx`.

---

## 1. Kiến trúc hiển thị độc lập (`FocusTimerBanner`)

- `FocusTimerBanner` được render ở cấp `App.tsx` (bên ngoài `TodayFocusPanel`) để **chuyển qua lại giữa các Smart View không làm ẩn hoặc reset đồng hồ**.
- **Desktop (`>= 768px`):** Hiện cố định ngay phía trên vùng nội dung chính (khi `idle` hiện thanh gọn cho phép chọn `15p / 25p / 45p` và chạy tự do; khi `running / paused / completed` hiện rõ tên việc, đồng hồ `mm:ss` và các nút điều khiển).
- **Mobile (`< 768px`):** Khi timer ở trạng thái `running`, `paused`, hoặc `completed`, thanh đồng hồ ghim cố định ở cạnh dưới màn hình để luôn theo dõi được khi cuộn danh sách.

---

## 2. Quy tắc Nghiệp vụ

### 2.1. Thời lượng & Chế độ
- Hai chế độ (`mode`): `'focus'` và `'break'`.
- Thời lượng tập trung cho phép chọn trước khi chạy: **`15 | 25 | 45` phút** (mặc định **`25` phút**).
- Thời lượng nghỉ ngắn cố định: **`5` phút**.

### 2.2. Đơn nhiệm & Chuyển phiên giữa các Task
- Tại một thời điểm chỉ có tối đa **1 phiên Timer** hoạt động, gắn với `activeTaskId` (hoặc `null` nếu chạy tập trung tự do).
- **Khi đang có phiên `running` hoặc `paused` gắn với Task A mà người dùng bấm `▶` trên Task B:**
  - Không tự ý hủy phiên đang chạy.
  - Hiển thị `ConfirmDialog`: `"Dừng phiên của '[Tên Task A]' để chuyển sang '[Tên Task B]'?"` với nút xác nhận `"Chuyển phiên"`.
  - Nếu người dùng xác nhận -> reset phiên cũ (không cộng dở phút chưa xong) và bắt đầu ngay phiên mới cho Task B.

### 2.3. Độ chính xác & Bền bỉ khi tải lại trang (Timestamp-based)
- Khi bắt đầu (`startFocus` / `startBreak`) hoặc tiếp tục (`resumeTimer`):
  - Tính `targetEndTimeMs = Date.now() + remainingMs` và lưu `TimerState` vào `localStorage` (`todolist_timer_v1`).
- Trong lúc `status === 'running'`:
  - `setInterval` (`250ms`) tính lại `remainingMs = Math.max(0, targetEndTimeMs - Date.now())` (không trừ tay `-1s` mỗi tick để tránh trôi giờ khi trình duyệt giảm xung nhịp tab chạy nền).
  - Hiển thị bằng `Math.ceil(remainingMs / 1000)` -> format `mm:ss`.
- **Khôi phục khi mở lại/F5 trang:**
  - Nếu `status === 'running'` và `targetEndTimeMs > Date.now()`: tiếp tục đếm ngược từ `targetEndTimeMs - Date.now()`.
  - Nếu `status === 'running'` và `targetEndTimeMs <= Date.now()` (hết giờ trong lúc đóng tab): kích hoạt hoàn tất phiên ngay lập tức khi mount.

### 2.4. Khi hết giờ (`status === 'completed'`)
- **Nếu là phiên `mode === 'focus'`:**
  1. Gọi callback `onFocusComplete(activeTaskId, focusDurationMinutes)` (chỉ kích hoạt đúng 1 lần cho mỗi phiên):
     - Nếu `activeTaskId` còn tồn tại trong `tasks`: cộng `focusDurationMinutes` vào `task.focusMinutesSpent`.
     - Thêm 1 bản ghi vào `focusLogs` (`id`, `taskId`, `date: todayKey`, `minutes: focusDurationMinutes`, `completedAt: now`).
  2. Nếu không tắt tiếng (`isMuted === false`), phát âm báo nhẹ bằng Web Audio API (`playTimerChime()`).
  3. Hiển thị nút gợi ý hành động tiếp theo: `"Bắt đầu nghỉ 5p"` và `"Đánh dấu xong việc này"` (nếu có `activeTaskId`).
- **Nếu là phiên `mode === 'break'`:** phát âm báo (nếu bật tiếng) và cho phép đặt lại về phiên `focus` mới (không ghi vào `focusLogs`).

### 2.5. Cập nhật `document.title` & Tình huống biên Task bị xóa/hoàn thành
- **`document.title`:**
  - Khi `status === 'running'` (hoặc `'paused'`): `"[mm:ss] {activeTaskTitle || 'Tập trung'} - Focus Todo"`.
  - Khi `status === 'idle'` hoặc `'completed'`: trả về `"Focus Todo"`.
- **Khi task đang chạy Timer bị đánh dấu hoàn thành hoặc bị xóa:**
  - Tự động gọi `stopIfMatchesTask(taskId)` đưa Timer về `'idle'` (`activeTaskId: null`, `remainingMs` theo `focusDurationMinutes`), **không** cộng phút dở dang và không crash nếu task vừa biến mất (nếu xóa rồi bấm Undo task, timer vẫn giữ ở trạng thái `idle`).

---

## 3. Tiêu chí kiểm thử trọng tâm (Acceptance & Tests)

- Đếm ngược theo `Date.now()` và `targetEndTimeMs` bằng `vi.useFakeTimers()`, kiểm tra `document.title` trong lúc chạy và sau khi xong.
- Khôi phục sau reload khi `targetEndTimeMs` đã quá hạn ở quá khứ -> tự hoàn tất phiên ngay khi mount và gọi `onFocusComplete` đúng 1 lần.
- Gọi `stopIfMatchesTask(activeTaskId)` đưa timer về `idle` mà không gọi `onFocusComplete`.
- Bấm `▶` trên task khác khi timer đang chạy/tạm dừng hiện `ConfirmDialog` với nút `"Chuyển phiên"`.
