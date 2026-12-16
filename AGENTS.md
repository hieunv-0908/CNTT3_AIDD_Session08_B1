# AGENTS.md

Hướng dẫn làm việc và quy ước kỹ thuật cho dự án **Focus Todo** (`focus-todo`).

## 1. Stack công nghệ
- **Frontend:** React 18, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`.
- **Testing:** Vitest, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`.
- **Backend & Production (Giai đoạn 3):** Một tiến trình Node.js duy nhất (`npm start`) phục vụ cả static build (`dist/`) và API, lắng nghe `0.0.0.0:$PORT`, sử dụng SQLite (tự động khởi tạo schema và seed dữ liệu mẫu nếu tệp DB chưa tồn tại).

## 2. Cấu trúc thư mục
```text
├── docs/
│   ├── specs/                  # Spec chuẩn (copy từ docs/superpowers/specs/)
│   ├── plans/                  # Plan thực thi (2026-12-15-todolist-app.md)
│   ├── superpowers/            # Spec & plan chi tiết ban đầu (01..05)
│   └── deploy.md               # Hướng dẫn deploy (tạo ở Giai đoạn 3)
├── src/
│   ├── types/todo.ts           # Domain types & constants (Single Source of Truth)
│   ├── utils/                  # Pure utilities: date.ts, taskFilters.ts, sound.ts
│   ├── services/               # storage.ts (localStorage), backup.ts (JSON Export/Import)
│   ├── hooks/                  # useTodoStore.ts, useFocusTimer.ts
│   ├── components/             # UI components (Header, Sidebar, Top3, Timer, TaskList, Modals)
│   └── test/setup.ts           # Vitest setup
├── templates/release-log.md    # Mẫu nhật ký phát hành
├── prompt-deploy.txt           # Yêu cầu đóng gói production
└── release-log.md              # Nhật ký phát hành bản v0.1
```

## 3. Lệnh thường dùng (Windows PowerShell dùng `npm.cmd` / `npx.cmd` nếu `npm.ps1` bị chặn)
- **Cài đặt dependencies:** `npm install` (hoặc `npm.cmd install`)
- **Chạy dev server:** `npm run dev` (hoặc `npm.cmd run dev`)
- **Chạy unit/integration test:** `npm test` (hoặc `npm.cmd test`)
- **Kiểm tra TypeScript:** `npx tsc --noEmit` (hoặc `npx.cmd tsc --noEmit`)
- **Build production:** `npm run build` (hoặc `npm.cmd run build`)
- **Chạy production server (từ Giai đoạn 3):** `npm start` (hoặc `npm.cmd start`) — tự khởi tạo schema & seed dữ liệu mẫu nếu chưa có DB.

## 4. Quy ước đặt tên & Code
- **Ngày giờ:** Mọi phép tính/so sánh ngày phải dùng ngày địa phương `YYYY-MM-DD` (`getLocalDateKey`, `localDateFromIso`), tuyệt đối không dùng `new Date().toISOString().slice(0, 10)`.
- **File & Symbol:** Components viết `PascalCase.tsx`, hooks viết `useCamelCase.ts`, utilities/services viết `camelCase.ts`, test đi kèm `*.test.ts(x)`.
- **Ràng buộc nghiệp vụ:** `title` dài 1–160 ký tự sau `trim()`, `note` tối đa 500 ký tự, tối đa 3 task `isPinnedTop3 === true`.

## 5. Quy tắc bảo mật & Quy trình
- **Không bao giờ** hardcode API key, mật khẩu, token hoặc secret vào code, file cấu hình, tài liệu hay log.
- Không commit `.env`, tệp SQLite (`*.db`, `*.sqlite`, `data/`) hoặc dữ liệu tạm.
- Không sửa phá vỡ các luồng và test đang chạy ổn định; thực thi đúng phạm vi từng task theo `docs/plans/2026-12-15-todolist-app.md`.
