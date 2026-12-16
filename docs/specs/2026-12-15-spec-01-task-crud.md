# Spec 01: Quản lý Công việc Cốt lõi (CRUD, Tìm kiếm, Sắp xếp & Undo)

- **Spec cha:** [Master Overview & Architecture](./2026-12-15-todolist-design.md)
- **Phạm vi:** Toàn bộ thao tác tạo, xem/tìm/sắp xếp, chỉnh sửa, đánh dấu hoàn thành, xóa đơn lẻ kèm hoàn tác 5 giây, và xóa hàng loạt việc đã xong.
- **Module liên quan:** `src/hooks/useTodoStore.ts`, `src/utils/taskFilters.ts`, `src/components/QuickAddForm.tsx`, `src/components/TaskList.tsx`, `src/components/TaskItem.tsx`, `src/components/TaskEditModal.tsx`, `src/components/UndoToast.tsx`, `src/components/ConfirmDialog.tsx`.

---

## 1. Quy tắc Dữ liệu & Validation

| Trường | Quy tắc bắt buộc | Giá trị mặc định khi tạo |
| :--- | :--- | :--- |
| `id` | `crypto.randomUUID()` | Tự sinh |
| `title` | `trim()`, độ dài `1–160` ký tự; từ chối chuỗi rỗng/chỉ có khoảng trắng | Bắt buộc nhập |
| `note` | Tối đa `500` ký tự | `""` |
| `priority` | `'high' \| 'medium' \| 'low'` | `'medium'` |
| `dueDate` | `'YYYY-MM-DD'` theo giờ địa phương hoặc `null` | Xem mục 2 |
| `status` | `'todo' \| 'done'` | `'todo'` |

---

## 2. Thêm công việc (Create — `QuickAddForm`)

1. **Thao tác nhanh:** Ô nhập đặt cố định trên đầu danh sách (`placeholder` chứa `"Thêm công việc mới"`). Gõ tiêu đề và nhấn `Enter` tạo ngay task mới rồi xóa trắng ô nhập để nhập tiếp.
2. **Tùy chọn mở rộng gọn nhẹ:** Ngay dưới/cạnh ô nhập có bộ chọn nhanh:
   - Hạn chót: `Hôm nay` / `Ngày mai` / `Chọn lịch` / `Không hạn`.
   - Mức ưu tiên: `Cao` / `Trung bình` / `Thấp`.
   - Nút `+ Ghi chú` mở rộng ô nhập `note` (tối đa 500 ký tự).
3. **Ngữ cảnh tab thông minh:**
   - Khi đang đứng ở tab `today` và người dùng **không tự đổi hạn**, mặc định gán `dueDate = todayKey` để task mới xuất hiện ngay trong tab đang xem.
   - Khi đang đứng ở tab `done`, nếu thêm task mới (có `status: 'todo'`), tự động chuyển `activeView` về `'all'` để người dùng thấy ngay việc vừa tạo.
4. **Lỗi nhập liệu:** Nhấn `Enter` khi tiêu đề rỗng/toàn khoảng trắng không tạo task và hiển thị nhắc nhẹ (không làm mất focus ô nhập).

---

## 3. Xem, Tìm kiếm & Sắp xếp (Read — `TaskList`)

1. **Tìm kiếm tức thì:** Ô tìm kiếm lọc không phân biệt hoa/thường trên cả `title` và `note` trong phạm vi `activeView` hiện tại. Khi ở tab `today`, tìm kiếm lọc đồng thời cả danh sách Top 3 ([Spec 02](./2026-12-15-spec-02-today-top3.md)) và `TaskList` bên dưới.
2. **Thứ tự sắp xếp mặc định** (áp dụng cho `today`, `overdue`, `upcoming`, `all`):
   1. `status === 'todo'` trước `'done'` (nếu tab `today` bật `"Hiện việc đã xong hôm nay"`).
   2. Có `dueDate` xếp trước `null`; trong nhóm có hạn thì `dueDate` tăng dần (cũ/sắp tới nhất lên đầu).
   3. Cùng `dueDate`: `priority` giảm dần (`high` -> `medium` -> `low`).
   4. Cùng mức ưu tiên: `createdAt` giảm dần (mới tạo hơn lên đầu).
3. **Thứ tự tab `done`:** `completedAt` giảm dần (vừa hoàn thành nằm trên cùng).
4. **Hành động & Empty States:**
   - Mỗi dòng `TaskItem` có các nút chuẩn hóa accessibility: checkbox hoàn thành, `▶` (`aria-label="Bắt đầu tập trung"`), `★` (`aria-label="Ghim Top 3"` / `"Gỡ khỏi Top 3"`), `✎` (`aria-label="Sửa công việc"`), `🗑` (`aria-label="Xóa công việc"`).
   - Nếu đang ở tab `today` và `TaskList` trống **do toàn bộ việc hôm nay đã được ghim lên Top 3**, hiển thị thông báo: `"Tất cả việc hôm nay đã được đưa vào vùng Tập trung ở trên"`.

---

## 4. Sửa & Hoàn thành (Update — `TaskItem`, `TaskEditModal`)

1. **Sửa nhanh tiêu đề (Inline Rename):**
   - Double-click vào tiêu đề task mở ô sửa trực tiếp; `Enter` để lưu, `Esc` để hủy.
   - Nếu nội dung mới sau `trim()` rỗng hoặc `> 160` ký tự -> từ chối lưu, giữ nguyên tiêu đề cũ và hiện thông báo lỗi ngắn (`"Tiêu đề không được để trống"` / `"Tối đa 160 ký tự"`).
2. **Sửa đầy đủ (`TaskEditModal`):**
   - Bấm `✎` mở modal cho phép sửa `title`, `note` (tối đa 500 ký tự), `dueDate` (có nút `"Xóa hạn"` để đưa về `null`), `priority`.
   - Lưu thành công cập nhật `updatedAt = now`.
3. **Đánh dấu hoàn thành / Chưa hoàn thành (`toggleTaskStatus`):**
   - Click checkbox đổi `'todo'` <-> `'done'`.
   - Chuyển sang `'done'` ghi `completedAt = now`; bỏ tích về `'todo'` đặt `completedAt = null`.
   - Nếu task đang gắn với Focus Timer -> thông báo cho Timer dừng về `idle` ([Spec 03](./2026-12-15-spec-03-focus-timer.md)).

---

## 5. Xóa & Hoàn tác (Delete & Undo — `UndoToast`, `ConfirmDialog`)

1. **Xóa đơn lẻ (`deleteTask`):**
   - Bấm `🗑` xóa ngay lập tức (không popup confirm) và hiện `UndoToast` trong **`5000ms`**: `"Đã xóa '[Tên việc]' — [Hoàn tác]"`.
   - Nếu task đang gắn với Focus Timer -> dừng Timer về `idle` ([Spec 03](./2026-12-15-spec-03-focus-timer.md)).
   - Xóa nhiều task liên tiếp: mỗi lần xóa mới ghi đè buffer Undo trước đó và reset đồng hồ 5 giây mới.
2. **Hoàn tác (`undoDelete`):**
   - Bấm `[Hoàn tác]` trong thời hạn 5 giây khôi phục nguyên trạng task vào danh sách.
   - **Tương tác với Top 3:** Nếu task trước khi xóa có `isPinnedTop3 === true` nhưng trong 5 giây đó người dùng đã ghim đủ `3` task khác, khôi phục task với `isPinnedTop3 = false` kèm thông báo nhẹ `"Đã khôi phục việc (vùng Top 3 đã đủ 3 việc)"`.
3. **Xóa hàng loạt (`clearDoneTasks`):**
   - Nút `"Dọn sạch việc đã xong"` (hiện ở tab `done`) bắt buộc mở `ConfirmDialog` xác nhận trước khi xóa vĩnh viễn toàn bộ task có `status === 'done'`.

---

## 6. Tiêu chí kiểm thử trọng tâm (Acceptance & Tests)

- `addTask`: tự gắn `dueDate = today` khi ở tab `today`; tự chuyển từ `done` sang `all`; từ chối `title` toàn khoảng trắng.
- `updateTask` / Inline edit: `Enter` lưu, `Esc` hủy, chuỗi rỗng khôi phục tiêu đề cũ và báo lỗi.
- `deleteTask` & `undoDelete`: khôi phục đầy đủ trong `<= 5000ms`, tự hết hạn sau `> 5000ms`, hạ `isPinnedTop3` về `false` nếu Top 3 đã đủ 3 slot lúc Undo.
- `clearDoneTasks`: chỉ thực thi sau khi xác nhận trên `ConfirmDialog`.
