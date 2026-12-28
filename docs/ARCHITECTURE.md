# KIẾN TRÚC HỆ THỐNG – KÍP 3 UREA

## 1. Luồng dữ liệu
Frontend (Next.js App Router) -> Backend API (`/api/*`) -> Validation (Zod) -> Permission Guard -> Service Layer -> Google Sheets / Drive API.

## 2. Cấu trúc Google Drive (`KIP3_UREA_STORAGE`)
- `01_HINH_ANH`: Ảnh hoạt động, album gallery.
- `02_TAI_LIEU`: SOP, OPL, checklist, biểu mẫu kỹ thuật.
- `03_BAO_CAO`: Báo cáo tháng/quý/năm xuất PDF/Excel.
- `04_MINH_CHUNG_THANH_TICH`: Ảnh/file đính kèm cho Vận hành, Thiết bị, Sáng kiến, Kỷ luật.
- `05_DAO_TAO`: Tài liệu và minh chứng đào tạo.
- `06_SAO_LUU`: Bản backup định kỳ của Spreadsheet.

## 3. Bảo mật & Chống ghi đè
- **Allowlist:** Chỉ email có trong sheet `USERS` với trạng thái `ACTIVE` mới đăng nhập được.
- **Chống trùng lặp:** Client gửi kèm `idempotency_key` (UUID) khi submit form.
- **Chống ghi đè đồng thời:** So khớp `updated_at` (Optimistic Concurrency Control) trước khi update dòng trên Google Sheets.
- **Drive Private:** Không bật chia sẻ công khai; Backend kiểm tra quyền trước khi trả stream/link tải.