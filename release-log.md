# Nhật ký bản 0.1

Link chạy: *(điền sau khi deploy lên Render)*
Dịch vụ dùng: Render Web Service (Free tier)
Commit gắn tag v0.1: `v0.1` (https://github.com/hieunv-0908/CNTT3_AIDD_Session08_B1/releases/tag/v0.1)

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

*(Giai đoạn 2 được bỏ qua theo yêu cầu người dùng; đã kiểm tra tự động 27/27 tests & chạy thử server production local `npm start` thành công. Điền kết quả bấm kiểm trên mạng & điện thoại sau khi deploy).*

| Tiêu chí | Ở máy | Trên mạng |
|---|---|---|
| 1. Thêm việc & Ghim Top 3 (tối đa 3 việc, không trùng list dưới) + Chạy Focus Timer giữ trạng thái khi chuyển tab/F5 *(Kiểm chính #1 trên điện thoại)* | Chưa bấm thủ công (bỏ qua Giai đoạn 2) | *(điền sau khi test trên điện thoại)* |
| 2. Tick hoàn thành (tiến độ ngày tăng ngay) & Xóa đơn lẻ kèm Undo Toast 5s *(Kiểm chính #2 trên điện thoại)* | Chưa bấm thủ công (bỏ qua Giai đoạn 2) | *(điền sau khi test trên điện thoại)* |
| 3. Sửa inline / Modal & validate tiêu đề rỗng/độ dài | Đã qua test tự động | *(tùy chọn)* |
| 4. 5 Smart Views (`Hôm nay`, `Quá hạn`, `Sắp tới`, `Tất cả`, `Đã xong`) & Tìm kiếm | Đã qua test tự động | *(tùy chọn)* |
| 5. Dọn sạch việc đã xong (Confirm Dialog) & Biểu đồ Nhịp độ 7 ngày | Đã qua test tự động | *(tùy chọn)* |
| 6. Export & Import JSON (Replace / Merge, <= 5MB) | Đã qua test tự động | *(tùy chọn)* |
| 7. Bản chạy thật `npm run build` + `npm start` (1 tiến trình Node + tự seed SQLite trên `PORT`) | Đạt (`htmlStatus=200`, `tasksCount=3`) | *(điền sau khi deploy)* |

## Cách quay lại bản trước

1. **Trên Render Dashboard:** Vào **Events** / **Deploys** của Web Service → chọn bản deploy ổn định trước đó → bấm **Rollback to this deploy** (hoặc **Manual Deploy** với commit/tag cũ).
2. **Qua Git:** `git checkout <commit-hash>` (hoặc `git revert <commit-hash>`) rồi push lên nhánh chính để Render tự build lại bản trước.

## Giới hạn người dùng thử cần biết

- Gói miễn phí (ví dụ Render Free tier) tự ngủ đông sau khoảng **15 phút** không có truy cập; lần mở lại đầu tiên mất khoảng **~1 phút** để server khởi động.
- Ổ đĩa trên gói miễn phí là tạm thời: khi server ngủ, khởi động lại hoặc redeploy, tệp SQLite sẽ bị mất và **tự động reset về dữ liệu mẫu ban đầu** (3 công việc + 1 phiên tập trung mẫu).
- Để lưu dữ liệu lâu dài trên bản `v0.1`, người dùng nên dùng nút **Sao lưu JSON** để Export về máy và Import lại khi cần.
