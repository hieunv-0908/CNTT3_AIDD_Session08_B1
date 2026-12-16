# Spec 04: Bộ lọc Thông minh (Smart Views), Tiến độ Ngày & Nhịp độ 7 Ngày

- **Spec cha:** [Master Overview & Architecture](./2026-12-15-todolist-design.md)
- **Phạm vi:** Định nghĩa 5 Smart Views và bộ đếm Sidebar, quy chuẩn ngày địa phương `YYYY-MM-DD`, công thức thanh Tiến độ hôm nay (`Daily Progress`), và biểu đồ cột Nhịp độ 7 ngày (`WeeklyPulseChart`).
- **Module liên quan:** `src/utils/date.ts`, `src/utils/taskFilters.ts`, `src/components/HeaderBar.tsx`, `src/components/Sidebar.tsx`, `src/components/WeeklyPulseChart.tsx`.

---

## 1. Quy chuẩn Ngày Địa phương (`src/utils/date.ts`)

- Mọi hàm lấy ngày hiện tại (`getLocalDateKey`) hoặc trích xuất ngày từ ISO timestamp (`localDateFromIso`) phải dùng các hàm lịch địa phương (`getFullYear()`, `getMonth() + 1`, `getDate()`).
- **Cấm dùng** `new Date().toISOString().slice(0, 10)` vì ở múi giờ UTC+7 (Việt Nam), khoảng `00:00–06:59` sáng sẽ bị lệch về ngày hôm trước.
- Định dạng hiển thị badge hạn chót (`formatDisplayDate(dateKey, todayKey)`):
  - `dateKey === todayKey` -> `"Hôm nay"`
  - `dateKey === addDaysLocal(todayKey, 1)` -> `"Ngày mai"`
  - Các ngày khác -> `"DD/MM"` (ví dụ `"18/12"`), kèm nhãn cảnh báo màu nổi bật nếu `dateKey < todayKey` và `status === 'todo'`.

---

## 2. Các Bộ lọc Thông minh (Smart Views)

Sidebar (Desktop) và thanh tab ngang (Mobile) hiển thị 5 bộ lọc kèm bộ đếm:
- Bộ đếm của 4 tab việc chưa xong (`today`, `overdue`, `upcoming`, `all`) chỉ đếm `status === 'todo'`.
- Bộ đếm tab `done` đếm toàn bộ `status === 'done'`.

| View ID | Nhãn hiển thị | Điều kiện lọc dữ liệu gốc | Ghi chú hiển thị ở `TaskList` |
| :--- | :--- | :--- | :--- |
| `today` | **Hôm nay** | `status === 'todo'` VÀ (`dueDate === todayKey` HOẶC `isPinnedTop3 === true`) | Loại trừ task `isPinnedTop3 === true` khỏi `TaskList` bên dưới vì đã nằm trong `TodayFocusPanel` ([Spec 02](./2026-12-15-spec-02-today-top3.md)); hỗ trợ toggle nhỏ `"Hiện việc đã xong hôm nay"`. |
| `overdue` | **Quá hạn** | `status === 'todo'` VÀ `dueDate !== null` VÀ `dueDate < todayKey` | Hiện đầy đủ (kể cả task đang ghim Top 3, kèm huy hiệu `★ Top 3`). |
| `upcoming` | **Sắp tới** | `status === 'todo'` VÀ `dueDate !== null` VÀ `dueDate > todayKey` | Hiện đầy đủ (kể cả task đang ghim Top 3). |
| `all` | **Tất cả** | `status === 'todo'` | Hiện toàn bộ task chưa xong (bao gồm task không có `dueDate`). |
| `done` | **Đã xong** | `status === 'done'` | Sắp xếp `completedAt` giảm dần; có nút `"Dọn sạch việc đã xong"`. |

---

## 3. Thanh Tiến độ Hôm nay (`Daily Progress` — `HeaderBar`)

- **Tập công việc trong ngày (`todayCohort`):** Một task thuộc `todayCohort` nếu thỏa mãn **ít nhất 1** điều kiện:
  1. `dueDate === todayKey`
  2. `isPinnedTop3 === true`
  3. `status === 'done'` VÀ `localDateFromIso(completedAt) === todayKey` (việc hoàn thành hôm nay, dù ban đầu không đặt hạn hôm nay).
- **Công thức tính:**
  - `completedToday` = số task trong `todayCohort` có `status === 'done'`.
  - `totalToday` = tổng số task trong `todayCohort`.
  - `percent = totalToday === 0 ? 0 : Math.round((completedToday / totalToday) * 100)`.
  - `focusMinutesToday` = tổng `minutes` của tất cả `focusLogs` có `date === todayKey`.
- **Chuỗi hiển thị trên `HeaderBar`:**
  `Hôm nay: {completedToday}/{totalToday} việc ({percent}%) • {focusMinutesToday}p tập trung` kèm thanh progress bar tỷ lệ `percent%`.

---

## 4. Biểu đồ Nhịp độ 7 Ngày (`WeeklyPulseChart`)

- Hiển thị **7 cột liên tiếp** tương ứng 7 ngày địa phương từ `addDaysLocal(todayKey, -6)` đến `todayKey` (cột cuối cùng bên phải là Hôm nay).
- **Dữ liệu mỗi cột (`WeeklyDayStat`):**
  - `completedCount`: số task có `status === 'done'` và `localDateFromIso(completedAt) === dateKey`.
  - `focusMinutes`: tổng `minutes` của các `focusLogs` có `date === dateKey`.
  - Chiều cao cột tính tỷ lệ theo `Math.max(...completedCounts, 1)`.
- **Tương tác & Trạng thái rỗng:**
  - Hover vào cột hiển thị tooltip: `Ngày DD/MM: {completedCount} việc xong • {focusMinutes}p tập trung`.
  - Nếu tổng `completedCount` cả 7 ngày bằng `0`: hiển thị biểu đồ nền mờ kèm thông điệp `"Hoàn thành việc đầu tiên để bắt đầu chuỗi nhịp độ của bạn"`.
- **Responsive:** Trên Mobile `< 768px`, `WeeklyPulseChart` được đặt trong ngăn phụ đóng/mở từ thanh công cụ phía trên để tiết kiệm không gian dọc.

---

## 5. Tiêu chí kiểm thử trọng tâm (Acceptance & Tests)

- `date.ts`: test tại `00:05` và `23:55` giờ địa phương không bị nhảy sang ngày UTC khác.
- `getSmartViewCounts` & `getVisibleTaskList`: khớp số đếm 5 tab, không trùng Top 3 trên `today`, giữ task ghim trên `overdue`/`all`.
- `computeDailyProgress`: kiểm tra cả 3 điều kiện của `todayCohort` và tính đúng `percent`, `focusMinutesToday`.
- `computeWeeklyPulse`: trả về đúng 7 ngày liên tiếp kết thúc ở `todayKey`, gom đúng `completedCount` và `focusMinutes` theo từng ngày; hiển thị thông điệp khích lệ khi cả 7 ngày đều `0`.
