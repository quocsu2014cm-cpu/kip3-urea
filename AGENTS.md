# QUY TẮC LÀM VIỆC & PHÁT TRIỂN DỰ ÁN (AGENTS.md)

1. Không hardcode dữ liệu nghiệp vụ, tài khoản, mật khẩu, trọng số điểm hay ngưỡng xếp loại.
2. Mọi API Route phải kiểm tra Session OAuth, RBAC theo module/action và validate đầu vào bằng Zod.
3. Không đặt Google Service Account credentials hoặc API Secret ở Frontend (`NEXT_PUBLIC_*`).
4. Không sử dụng số thứ tự dòng Google Sheets làm khóa chính; dùng UUIDv4.
5. Mọi thao tác ghi/sửa/xóa/duyệt quan trọng phải ghi vào `AUDIT_LOG`.
6. Không dùng dữ liệu mẫu trong môi trường Production.
7. Mỗi màn hình phải có đủ 4 trạng thái: Loading, Empty, Error, Success.
8. Luôn chạy `tsc --noEmit`, `eslint`, và `next build` trước khi xác nhận hoàn thành từng Phase.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
