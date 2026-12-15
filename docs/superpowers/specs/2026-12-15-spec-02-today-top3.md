# Spec 02: Vùng "Tập trung hôm nay" (Today's Top 3)

- **Spec cha:** [Master Overview & Architecture](./2026-12-15-todolist-design.md)
- **Phạm vi:** Khu vực ghim tối đa 3 công việc quan trọng nhất trong ngày (`TodayFocusPanel`), quy tắc ghim/gỡ ghim, hiển thị tránh trùng lặp, và dọn tự động khi qua ngày mới.
- **Module liên quan:** `src/utils/taskFilters.ts`, `src/hooks/useTodoStore.ts`, `src/components/TodayFocusPanel.tsx`, `src/components/TaskItem.tsx`.

---

## 1. Mục tiêu Trải nghiệm

Giảm cảm giác quá tải khi danh sách việc dài ra: mỗi ngày người dùng chủ động chọn tối đa **3 việc quan trọng nhất** đưa lên vùng nổi bật trên cùng để tập trung xử lý dứt điểm trước khi làm các việc khác.

---

## 2. Quy tắc Nghiệp vụ & Hiển thị

### 2.1. Giới hạn cứng 3 vị trí (`MAX_TOP3_PINNED = 3`)
- Trong toàn bộ danh sách `tasks`, tổng số phần tử có `isPinnedTop3 === true` không bao giờ vượt quá `3`.
- Vùng `TodayFocusPanel` luôn hiển thị rõ bộ đếm `Top 3: {count}/3` và các slot trống gợi ý (`"Trống - Bấm ★ ở danh sách dưới để ghim vào đây"`) khi số task ghim `< 3`.

### 2.2. Thao tác Ghim / Bỏ ghim (`togglePinTop3`)
- **Ghim (`★`):** Khi số task ghim `< 3`, bấm `★` trên một task `'todo'` đặt `isPinnedTop3 = true` và `updatedAt = now`.
- **Khi đã đủ `3/3`:** Bấm `★` trên task thứ 4 không tự ý đẩy task cũ ra; giữ nguyên danh sách ghim và hiển thị thông báo ngắn (`top3Notice`): `"Đã đủ 3 việc tập trung hôm nay. Hãy hoàn thành hoặc gỡ bớt 1 việc."`.
- **Gỡ ghim (`Gỡ ★`):** Đặt `isPinnedTop3 = false`; nếu ở tab `today`, task tự động quay xuống `TaskList` bên dưới theo đúng thứ tự sắp xếp.

### 2.3. Phạm vi hiển thị & Chống trùng lặp giữa các Tab
- **Chỉ render `TodayFocusPanel` khi `activeView === 'today'`:** Giúp các tab `Quá hạn`, `Sắp tới`, `Tất cả`, `Đã xong` gọn thoáng ngay từ đầu trang (đặc biệt trên Mobile `< 768px`).
- **Không lặp dòng trên tab `today`:** Các task có `isPinnedTop3 === true` chỉ hiển thị trong `TodayFocusPanel` và **bị loại trừ khỏi `TaskList` bên dưới** khi `activeView === 'today'`.
- **Giữ đầy đủ trên các tab khác:** Trên `overdue`, `upcoming`, `all`, `TaskList` vẫn hiển thị đầy đủ các task khớp bộ lọc thời gian (kèm huy hiệu `★ Top 3` nếu `isPinnedTop3 === true`) để task ghim bị quá hạn hoặc có hạn tương lai không biến mất khỏi tab đó.

### 2.4. Hành vi khi task trong Top 3 hoàn thành
- Khi người dùng tích hoàn thành một task đang ở Top 3 trong ngày:
  - Giữ nguyên task đó trong `TodayFocusPanel` ở trạng thái gạch ngang suốt ngày hôm đó để người dùng nhìn thấy thành quả rõ rệt.
  - Vẫn giữ nút `Gỡ ★` bên cạnh để người dùng chủ động giải phóng slot nếu muốn ghim tiếp việc thứ 4 trong cùng ngày.
  - Thanh tìm kiếm trên tab `today` lọc đồng thời danh sách trong `TodayFocusPanel`.

### 2.5. Dọn dẹp tự động qua ngày mới (Auto Rollover Cleanup)
- Khi ứng dụng khởi chạy (hoặc chuyển sang ngày mới), so sánh `data.lastActiveDate` với `todayKey` (theo giờ địa phương):
  - Nếu `data.lastActiveDate !== todayKey`:
    - Tất cả task có `isPinnedTop3 === true && status === 'done'` tự động chuyển `isPinnedTop3 = false` (không xóa task, chỉ trả về lịch sử `Đã xong`).
    - Tất cả task có `isPinnedTop3 === true && status === 'todo'` **được giữ nguyên** trên Top 3 để làm tiếp.
    - Cập nhật `lastActiveDate = todayKey` và lưu xuống `localStorage`.

---

## 3. Tiêu chí kiểm thử trọng tâm (Acceptance & Tests)

- `canPinTaskToTop3`: trả về `allowed: false` khi đã có 3 task `isPinnedTop3 === true`; luôn cho phép gỡ ghim.
- `getTodayTop3Tasks` & `getVisibleTaskList`: trên tab `today` không trả về trùng task đã ghim; trên `overdue` và `all` vẫn giữ task đã ghim.
- Rollover ngày mới: với `lastActiveDate = '2026-12-14'` và `todayKey = '2026-12-15'`, chỉ các task Top 3 đã `done` bị gỡ ghim, task Top 3 còn `todo` vẫn giữ `isPinnedTop3 === true`.
