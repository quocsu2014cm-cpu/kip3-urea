# THIẾT KẾ CƠ SỞ DỮ LIỆU GOOGLE SHEETS (`KIP3_UREA_DATABASE`)

## Quy ước chung
- Mỗi bảng là 1 Sheet riêng biệt.
- Khóa chính là cột `id` (UUIDv4). Không dùng Row Index làm ID.
- Mọi bảng nghiệp vụ đều có: `created_at`, `updated_at`, `created_by`, `updated_by`, `status`.
- Ngày giờ lưu theo chuẩn ISO 8601 (`YYYY-MM-DDTHH:mm:ss+07:00`).
- Soft-delete: Đổi `status` thành `DELETED` thay vì xóa vật lý dòng.

## Danh sách 19 Sheet
1. `USERS` – Tài khoản đăng nhập & role
2. `MEMBERS` – Hồ sơ thành viên Kíp 3
3. `ROLES` – Ma trận phân quyền theo module
4. `ACTIVITIES` – Ghi nhận Vận hành, Đoàn thể, Tuân thủ/Kỷ luật
5. `ACTIVITY_TYPES` – Danh mục loại hoạt động & hệ số điểm
6. `TASKS` – Nhiệm vụ được giao & tiến độ
7. `TRAINING` – Công tác đào tạo
8. `EQUIPMENT` – Chăm sóc thiết bị
9. `IDEAS` – Ý tưởng & sáng kiến
10. `EVENTS` – Lịch sự kiện kíp
11. `FEEDBACK` – Ý kiến phản hồi
12. `REWARDS` – Khen thưởng & xếp loại
13. `PHOTOS` – Metadata hình ảnh trên Drive
14. `DOCUMENTS` – Metadata tài liệu trên Drive
15. `NOTES` – Ghi chú nội bộ Admin (chỉ ADMIN)
16. `SCORING_CONFIG` – Cấu hình trọng số & ngưỡng xếp loại theo kỳ
17. `MONTHLY_SCORES` – Bảng chốt điểm tổng hợp theo tháng
18. `AUDIT_LOG` – Nhật ký thao tác hệ thống
19. `NOTIFICATIONS` – Thông báo hệ thống