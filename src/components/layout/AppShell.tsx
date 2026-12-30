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
  AlertCircle,
  KeyRound,
  Loader2,
  CheckCircle2,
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

  // State cho hộp thoại Đổi mật khẩu
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");

  // Kiểm tra đang ở Tab nào
  const isGoalsTab = pathname === "/goals" || pathname.startsWith("/goals/");
  const isBacklogTab = pathname === "/backlog" || pathname.startsWith("/backlog/");
  const isOpsTab = !isGoalsTab && !isBacklogTab;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  function openPwModal() {
    setPwError("");
    setPwSuccess("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwModalOpen(true);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError("");
    setPwSuccess("");

    if (newPassword !== confirmPassword) {
      setPwError("Mật khẩu mới và xác nhận mật khẩu không khớp.");
      return;
    }

    setPwLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwError(data.error || "Đổi mật khẩu thất bại.");
      } else {
        setPwSuccess(data.message || "Đổi mật khẩu thành công!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setPwError("Có lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setPwLoading(false);
    }
  }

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

      {/* Sidebar bên trái */}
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
              isOpsTab &&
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
                    isOpsTab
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
                <Link
                  href="/backlog"
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    isBacklogTab
                      ? "bg-white text-[#142D45] shadow-sm"
                      : "text-slate-600 hover:text-[#142D45]"
                  }`}
                >
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                  Theo dõi Tồn đọng
                </Link>
              </div>

              <p className="truncate text-sm font-bold text-[#142D45] md:hidden">
                Kíp 3 – Urea
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <div className="text-right leading-tight">
                <p className="max-w-[110px] truncate text-xs font-bold uppercase text-[#142D45] sm:max-w-none">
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

              {/* Nút Đổi mật khẩu */}
              <button
                type="button"
                onClick={openPwModal}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                title="Đổi mật khẩu"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#1D4562]" />
                <span className="hidden sm:inline">Đổi MK</span>
              </button>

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
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                isOpsTab
                  ? "bg-white text-[#142D45] shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <Factory className="h-3.5 w-3.5 text-[#21966B]" />
              Vận hành
            </Link>
            <Link
              href="/goals"
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                isGoalsTab
                  ? "bg-white text-[#142D45] shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <Target className="h-3.5 w-3.5 text-[#1D4562]" />
              Mục tiêu
            </Link>
            <Link
              href="/backlog"
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                isBacklogTab
                  ? "bg-white text-[#142D45] shadow-sm"
                  : "text-slate-600"
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
              Tồn đọng
            </Link>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5">{children}</main>
      </div>

      {/* Modal Đổi mật khẩu */}
      {pwModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 print:hidden">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-[#1D4562]" />
                <h3 className="text-base font-bold text-[#142D45]">
                  Đổi mật khẩu
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPwModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Mật khẩu hiện tại *
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#1D4562] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Mật khẩu mới *
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#1D4562] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Xác nhận mật khẩu mới *
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 focus:border-[#1D4562] focus:outline-none"
                />
              </div>

              {pwError && (
                <div className="rounded-lg bg-red-50 p-2.5 text-xs text-red-600">
                  {pwError}
                </div>
              )}

              {pwSuccess && (
                <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 p-2.5 text-xs text-[#21966B]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{pwSuccess}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPwModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={pwLoading}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#21966B] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {pwLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Lưu mật khẩu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}