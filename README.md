# THEO DÕI VẬN HÀNH – KÍP 3 – UREA (v1.0)

Hệ thống quản trị nội bộ, ghi nhận thành tích, chăm sóc thiết bị, đào tạo, giao việc và đánh giá năng lực thành viên Kíp 3 – Xưởng Urea.

## Công nghệ
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Lucide React, Recharts
- **Backend:** Next.js Route Handlers (Vercel Functions), Zod, Google OAuth 2.0
- **Database:** Google Sheets (`KIP3_UREA_DATABASE`)
- **Storage:** Google Drive (`KIP3_UREA_STORAGE`)
- **Deploy:** Vercel (GitHub CI/CD)

## Cấu trúc thư mục
Xem chi tiết tại `docs/ARCHITECTURE.md` và cấu trúc bảng dữ liệu tại `docs/DATA_DICTIONARY.md`.

## Khởi chạy local (Development)
1. Cài đặt thư viện: `npm install`
2. Sao chép `.env.example` thành `.env.local` và điền biến môi trường Google OAuth / Service Account.
3. Chạy ứng dụng: `npm run dev`
4. Kiểm thử: `npm run test` | Kiểm tra type: `npx tsc --noEmit` | Build: `npm run build`