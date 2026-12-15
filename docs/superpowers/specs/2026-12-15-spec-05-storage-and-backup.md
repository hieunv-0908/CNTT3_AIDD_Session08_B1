# Spec 05: Lưu trữ Cục bộ (`localStorage`) & Sao lưu/Khôi phục JSON

- **Spec cha:** [Master Overview & Architecture](./2026-12-15-todolist-design.md)
- **Phạm vi:** Chiến lược lưu trữ `localStorage`, xử lý lỗi dữ liệu hỏng hoặc đầy dung lượng, nâng cấp schema (`schemaVersion`), và luồng Xuất/Nhập sao lưu file JSON.
- **Module liên quan:** `src/services/storage.ts`, `src/services/backup.ts`, `src/components/BackupModal.tsx`.

---

## 1. Chiến lược Lưu trữ `localStorage` (`src/services/storage.ts`)

### 1.1. Tách 2 Key Lưu trữ
1. `todolist_app_v1`: lưu `AppStorageData` (`schemaVersion: 1`, `lastActiveDate`, `tasks`, `focusLogs`).
2. `todolist_timer_v1`: lưu `TimerState` tách riêng để thao tác đổi trạng thái timer không phải serialize lại toàn bộ mảng `tasks` và `focusLogs`.

### 1.2. Xử lý dữ liệu hỏng (`Corrupted JSON`)
- Khi đọc `todolist_app_v1`, nếu `JSON.parse` ném lỗi hoặc payload không có `schemaVersion` hợp lệ / `tasks` không phải mảng:
  1. **Không âm thầm ghi đè** chuỗi gốc trên `todolist_app_v1` trước khi sao lưu.
  2. Lưu nguyên chuỗi gốc bị lỗi vào key dự phòng `todolist_app_v1_corrupted_backup` (bọc `try/catch`).
  3. Trả về `AppStorageData` rỗng an toàn (`schemaVersion: 1`, `lastActiveDate: todayKey`, `tasks: []`, `focusLogs: []`) kèm cờ `corruptedWarning: true` để UI hiển thị banner cảnh báo rõ ràng cho người dùng.

### 1.3. Xử lý đầy bộ nhớ (`QuotaExceededError`)
- Mọi lời gọi `localStorage.setItem` phải bọc `try/catch`.
- Nếu gặp `QuotaExceededError` (hoặc trình duyệt chặn storage):
  - Trả về `{ ok: false, quotaExceeded: true }` để `useTodoStore` giữ nguyên state hiện tại trên RAM (ứng dụng không crash giữa chừng).
  - Hiển thị banner cảnh báo nhắc người dùng **Xuất JSON sao lưu** hoặc dọn bớt các công việc đã xong.

### 1.4. Schema Migration
- Luôn đi qua hàm `migrateData(raw)` trước khi sử dụng dữ liệu đọc từ `localStorage`. Ở `schemaVersion: 1`, chuẩn hóa các trường tùy chọn còn thiếu (như `note = ""`, `focusLogs = []`) về đúng kiểu `AppStorageData`.

---

## 2. Sao lưu & Khôi phục JSON (`src/services/backup.ts`, `BackupModal`)

### 2.1. Export JSON
- Đóng gói `BackupPayload`:
  ```ts
  {
    schemaVersion: 1,
    exportedAt: string, // ISO timestamp lúc xuất
    tasks: Task[],
    focusLogs: FocusLog[],
  }
  ```
- Tự động tải xuống trình duyệt với tên file chuẩn: `focus-todo-backup-YYYY-MM-DD.json` (dùng ngày địa phương `todayKey`).

### 2.2. Import JSON & Validation
1. **Kiểm tra trước khi đụng dữ liệu hiện tại:**
   - Giới hạn dung lượng file tối đa **`5MB` (`5 * 1024 * 1024` bytes)**. Vượt quá -> báo lỗi ngay.
   - Parse JSON an toàn; kiểm tra `schemaVersion === 1` và `Array.isArray(tasks)`.
   - Mỗi phần tử trong `tasks` bắt buộc có tối thiểu `id` (chuỗi không rỗng), `title` (chuỗi `trim()` không rỗng), `status` (`'todo' | 'done'`), `priority` (`'high' | 'medium' | 'low'`). Các trường còn lại nếu thiếu được chuẩn hóa mặc định an toàn.
   - Trường `focusLogs`:
     - Nếu thiếu hoặc `undefined`: mặc định thành `[]`.
     - Nếu có mặt: bắt buộc là mảng; mỗi phần tử phải có `id` (chuỗi), `date` (khớp `/^\d{4}-\d{2}-\d{2}$/`), `minutes` (số dương `> 0`).
   - Nếu bất kỳ bước nào không hợp lệ -> hiển thị thông báo lỗi cụ thể trong `BackupModal` và **giữ nguyên 100% dữ liệu đang có**.

2. **Xem trước & 2 Chế độ Khôi phục (`BackupModal`):**
   - Hiển thị tóm tắt số lượng task và số phiên tập trung đọc được từ file.
   - Người dùng chọn 1 trong 2 chế độ:
     - **Ghi đè toàn bộ (Replace — mặc định):** thay thế toàn bộ `tasks` và `focusLogs` hiện tại bằng dữ liệu từ file.
     - **Hợp nhất (Merge):** chỉ thêm những `tasks` từ file có `id` chưa tồn tại trong `tasks` hiện tại **và** chỉ thêm những `focusLogs` từ file có `id` chưa tồn tại trong `focusLogs` hiện tại (tránh ghi đè việc vừa tạo và giữ nguyên lịch sử tập trung của cả hai bên).

3. **Bảo toàn ràng buộc Top 3 sau Import:**
   - Sau khi Replace hoặc Merge, nếu tổng số task có `isPinnedTop3 === true` lớn hơn `3`: giữ nguyên `isPinnedTop3 = true` cho **3 task đầu tiên** và tự động chuyển `isPinnedTop3 = false` cho phần dư, kèm thông báo số task đã tự gỡ ghim (`unpinnedOverflowCount`).

---

## 3. Tiêu chí kiểm thử trọng tâm (Acceptance & Tests)

- `loadAppData`: JSON hỏng được chép sang `todolist_app_v1_corrupted_backup`, trả về state rỗng với `corruptedWarning: true`.
- `saveAppData`: `QuotaExceededError` không ném exception ra ngoài và trả về `{ ok: false, quotaExceeded: true }`.
- `validateAndParseBackup`: từ chối file `> 5MB`, từ chối JSON lỗi hoặc `schemaVersion` lạ, từ chối `focusLogs` sai định dạng ngày/phút âm, mặc định `focusLogs: []` khi thiếu.
- `applyBackupImport`: kiểm tra cả chế độ `replace` lẫn `merge` (chống trùng `id` cho cả `tasks` và `focusLogs`), và tự cắt Top 3 về tối đa `3`.
