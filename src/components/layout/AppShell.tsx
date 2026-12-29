"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Activity,
  GraduationCap,
  Wrench,
  ClipboardList,
  Lightbulb,
  Users,
  ShieldAlert,
  Award,
  Image as ImageIcon,
  FileText,
  Calendar,
  MessageSquare,
  StickyNote,
  BarChart3,
  UserCog,
  Link2,
  LogOut,
  Factory,
  Menu,
  X,
  Target,
} from "lucide-react";

interface AppShellProps {
  userName: string;
  userEmail: string;
  role: string;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "01. Dashboard", icon: LayoutDashboard },
  { href: "/operations", label: "02. Vận hành", icon: Activity },
  { href: "/training", label: "03. Đào tạo", icon: GraduationCap },
  { href: "/equipment", label: "04. Chăm sóc TB", icon: Wrench },
  { href: "/tasks", label: "05. Nhiệm vụ", icon: ClipboardList },
  { href: "/ideas", label: "06. Ý tưởng – Sáng kiến", icon: Lightbulb },
  { href: "/union", label: "07. Đoàn thể", icon: Users },
  { href: "/compliance", label: "08. Tuân thủ – Kỷ luật", icon: ShieldAlert },
  { href: "/rewards", label: "09. Khen thưởng", icon: Award },
  { href: "/gallery", label: "10. Hình ảnh", icon: ImageIcon },
  { href: "/documents", label: "11. Tài liệu", icon: FileText },
  { href: "/events", label: "12. Lịch sự kiện", icon: Calendar },
  { href: "/feedback", label: "13. Ý kiến phản hồi", icon: MessageSquare },
  { href: "/admin/notes", label: "14. Ghi chú Admin", icon: StickyNote },
  { href: "/reports", label: "15. Báo cáo", icon: BarChart3 },
];

export function AppShell({
  userName,
  userEmail,
  role,
  signOutAction,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Kiểm tra đang ở Tab nào
  const isGoalsTab = pathname === "/goals" || pathname.startsWith("/goals/");

  // Tự đóng menu khi chuyển sang trang khác trên điện thoại
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const items =
    role === "ADMIN"
      ? [
          ...NAV_ITEMS,
          { href: "/admin/members", label: "16. Thành viên", icon: UserCog },
          { href: "/links", label: "17. Liên kết nhanh", icon: Link2 },
        ]
      : [
          ...NAV_ITEMS,
          { href: "/links", label: "17. Liên kết nhanh", icon: Link2 },
        ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Lớp nền mờ khi mở menu trên điện thoại */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden print:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar bên trái: trượt trên điện thoại, cố định trên máy tính */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col bg-[#142D45] text-white transition-transform duration-200 ease-in-out lg:static lg:z-auto lg:w-60 lg:translate-x-0 print:hidden ${
          mobileMenuOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#21966B]">
              <Factory className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-wide">
                KÍP 3 – UREA
              </p>
              <p className="truncate text-[11px] text-slate-300">
                Theo dõi vận hành
              </p>
            </div>
          </div>

          {/* Nút đóng X chỉ hiện trên điện thoại */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {items.map((item) => {
            const Icon = item.icon;
            const active =
              !isGoalsTab &&
              (pathname === item.href || pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-[#21966B] text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Khu vực nội dung chính */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white print:hidden">
          <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              {/* Nút mở menu ☰ chỉ hiện trên điện thoại */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-[#142D45] hover:bg-slate-50 lg:hidden"
                aria-label="Mở menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Thanh Tab chuyển phân hệ trên máy tính */}
              <div className="hidden items-center gap-1 rounded-lg bg-slate-100 p-1 md:flex">
                <Link
                  href="/dashboard"
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    !isGoalsTab
                      ? "bg-white text-[#142D45] shadow-sm"
                      : "text-slate-600 hover:text-[#142D45]"
                  }`}
                >
                  <Factory className="h-3.5 w-3.5 text-[#21966B]" />
                  Vận hành Sản xuất
                </Link>
                <Link
                  href="/goals"
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    isGoalsTab
                      ? "bg-white text-[#142D45] shadow-sm"
                      : "text-slate-600 hover:text-[#142D45]"
                  }`}
                >
                  <Target className="h-3.5 w-3.5 text-[#1D4562]" />
                  Theo dõi Mục tiêu
                </Link>
              </div>

              {/* Tiêu đề gọn trên điện thoại */}
              <p className="truncate text-sm font-bold text-[#142D45] md:hidden">
                Kíp 3 – Urea
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="text-right leading-tight">
                <p className="max-w-[120px] truncate text-xs font-bold uppercase text-[#142D45] sm:max-w-none">
                  {userName}
                </p>
                <p className="hidden text-[11px] text-slate-500 sm:block">
                  {userEmail} •{" "}
                  <span className="font-semibold text-[#21966B]">{role}</span>
                </p>
                <p className="text-[10px] font-semibold text-[#21966B] sm:hidden">
                  {role}
                </p>
              </div>
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 sm:px-3"
                  title="Đăng xuất"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </form>
            </div>
          </div>

          {/* Thanh Tab chuyển phân hệ trên điện thoại */}
          <div className="flex items-center gap-1.5 border-t border-slate-100 bg-slate-50 px-3 py-1.5 md:hidden">
            <Link
              href="/dashboard"
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                !isGoalsTab
                  ? "bg-white text-[#142D45] shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <Factory className="h-3.5 w-3.5 text-[#21966B]" />
              Vận hành SX
            </Link>
            <Link
              href="/goals"
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                isGoalsTab
                  ? "bg-white text-[#142D45] shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <Target className="h-3.5 w-3.5 text-[#1D4562]" />
              Mục tiêu
            </Link>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5">{children}</main>
      </div>
    </div>
  );
}