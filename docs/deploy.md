# Hướng dẫn triển khai bản chạy thật (v0.1)

Ứng dụng **Focus Todo** chạy trên **một tiến trình Node.js duy nhất** (`npm start`), phục vụ đồng thời giao diện tĩnh (`dist/`) và API SQLite (`/api/health`, `/api/state`) trên `0.0.0.0:$PORT`.

---

## 1. Kiến trúc chạy Production
- **Build Command:** `npm install --include=dev && npm run build`
- **Start Command:** `npm start` (chạy `node server/index.js`)
- **Cổng lắng nghe:** Lấy tự động từ biến môi trường `PORT` (mặc định `3000` khi chạy local), host `0.0.0.0`.
- **Cơ sở dữ liệu SQLite:** Khi khởi động, server tự tạo thư mục `data/` và tệp SQLite (nếu chưa có), tự khởi tạo schema (`tasks`, `focus_logs`, `app_meta`) và nạp **3 công việc + 1 phiên tập trung mẫu** nếu bảng `tasks` đang trống.

---

## 2. Các bước đưa lên Render (Gói miễn phí)
1. Đẩy mã nguồn (kèm tag `v0.1`) lên GitHub.
2. Đăng nhập [Render](https://render.com) → chọn **New +** → **Web Service**.
3. Kết nối repo GitHub của bạn và cấu hình:
   - **Environment / Runtime:** `Node` (phiên bản Node >= `22.13.0`, đã khai báo trong `package.json`).  
   - **Build Command:** `npm install --include=dev && npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
4. **Biến môi trường (Environment Variables — chỉ điền giá trị mẫu, không chứa bí mật):**
   - `NODE_ENV` = `production`
   - `SQLITE_PATH` = `./data/focus-todo.db` *(tùy chọn, mặc định đã dùng đường dẫn này)*
   - *(Không cần khai báo `PORT` trên Render vì nền tảng tự truyền `PORT` vào tiến trình).*
5. Bấm **Create Web Service**, chờ build xong và mở URL `.onrender.com` để kiểm tra.

---

## 3. Lưu ý quan trọng cho người dùng thử (Giới hạn gói miễn phí)
> [!WARNING]
> - **Ngủ đông (Spin down):** Trên gói miễn phí của Render, dịch vụ sẽ tự ngủ sau khoảng **15 phút** không có truy cập. Lần mở lại đầu tiên có thể mất khoảng **~1 phút** để server khởi động lại.
> - **Dữ liệu SQLite không lưu vĩnh viễn:** Ổ đĩa của gói miễn phí là tạm thời (ephemeral). Mỗi khi server ngủ, khởi động lại hoặc redeploy, tệp SQLite sẽ bị xóa và **tự động nạp lại về dữ liệu mẫu ban đầu** (với 3 công việc mẫu).
> - Nếu muốn giữ dữ liệu cá nhân lâu dài trên bản `v0.1`, hãy dùng nút **Sao lưu JSON** để tải về máy và **Import JSON** khi cần.

---

## 4. Cách quay lại bản trước (Rollback)
1. **Trên Render Dashboard:** Vào mục **Events** hoặc **Deploys** của Web Service → chọn bản deploy trước đó đang ổn định → bấm **Rollback to this deploy** (hoặc **Manual Deploy** với commit/tag cũ).
2. **Qua Git:** Checkout lại commit/tag ổn định trước đó (`git checkout <commit-hash>`) hoặc revert commit lỗi rồi đẩy lên nhánh chính để Render tự build lại.
